#!/bin/sh

CONF_FILE="etc/camera.conf"
YI_HACK_PREFIX="/tmp/sd/yi-hack"

get_config()
{
    grep -w "$1" "$YI_HACK_PREFIX/$CONF_FILE" | cut -d "=" -f2-
}

umask 077
TMPDIR="/tmp/yi-config-load.$$"
mkdir "$TMPDIR" || exit 1
TMPOUT="$TMPDIR/upload"
TMPOUTbz2="$TMPDIR/config.tar.bz2"

cleanup() { cd /; rm -rf "$TMPDIR"; }
fail_upload()
{
    cleanup
    printf "Content-type: text/plain\r\n\r\n"
    printf "Upload failed\r\n"
    exit 1
}

case "$CONTENT_LENGTH" in ''|*[!0-9]*) fail_upload ;; esac
[ "$REQUEST_METHOD" = "POST" ] || fail_upload
if [ "$CONTENT_LENGTH" -gt 10000 ]; then
    cat > /dev/null
    fail_upload
fi
cat > "$TMPOUT" || fail_upload

# Extract the file part from the multipart/form-data request.
LINES=$(grep -c "" "$TMPOUT")
l=1
LENSKIPSTART=0
LENSKIPEND=0
while true; do
    if [ "$l" -eq 1 ]; then
        ROW=$(sed -n '1p' "$TMPOUT")
        BOUNDARY=${#ROW}
        LENSKIPSTART=$((BOUNDARY + 1))
        LENSKIPEND=$((BOUNDARY + 1))
    elif [ "$l" -le 4 ]; then
        ROW=$(sed -n "${l}p" "$TMPOUT")
        ROWLEN=${#ROW}
        LENSKIPSTART=$((LENSKIPSTART + ROWLEN + 1))
    elif [ "$l" -lt "$LINES" ]; then
        :
    else
        break
    fi
    l=$((l + 1))
done

LEN=$((CONTENT_LENGTH - LENSKIPSTART - LENSKIPEND + 2))
[ "$LEN" -gt 0 ] || fail_upload
dd if="$TMPOUT" of="$TMPOUTbz2" bs=1 skip="$LENSKIPSTART" count="$LEN" 2>/dev/null || fail_upload

# Reject links, directories and special files before extracting the archive.
tar tvjf "$TMPOUTbz2" > "$TMPDIR/types" 2>/dev/null || fail_upload
while IFS= read -r ENTRY; do
    case "$ENTRY" in -*) ;; *) fail_upload ;; esac
done < "$TMPDIR/types"

# Only flat config files and the optional hostname file are accepted.
tar tjf "$TMPOUTbz2" > "$TMPDIR/members" 2>/dev/null || fail_upload
while IFS= read -r ENTRY; do
    case "$ENTRY" in
        ""|*/*|*\\*|.*) fail_upload ;;
        hostname|*.conf) ;;
        *) fail_upload ;;
    esac
done < "$TMPDIR/members"

cd "$TMPDIR" || fail_upload
tar jxf "$TMPOUTbz2" >/dev/null 2>&1 || fail_upload
[ -f system.conf ] && [ -f camera.conf ] || fail_upload

for FILE in *.conf; do
    [ -f "$FILE" ] || continue
    mv -f "$FILE" "$YI_HACK_PREFIX/etc/" || fail_upload
done
if [ -f hostname ]; then
    mv -f hostname "$YI_HACK_PREFIX/etc/hostname" || fail_upload
    chmod 0644 "$YI_HACK_PREFIX/etc/hostname"
fi
chmod 0644 "$YI_HACK_PREFIX/etc/"*.conf
cleanup

printf "Content-type: text/plain\r\n\r\n"
printf "Upload completed successfully, restart your camera\r\n"

if [ ! -f "$YI_HACK_PREFIX/$CONF_FILE" ]; then exit 0; fi
if [ "$(get_config SWITCH_ON)" = "no" ]; then ipc_cmd -t off; else ipc_cmd -t on; fi
if [ "$(get_config SAVE_VIDEO_ON_MOTION)" = "no" ]; then ipc_cmd -v always; else ipc_cmd -v detect; fi
ipc_cmd -s "$(get_config SENSITIVITY)"
if [ "$(get_config LED)" = "no" ]; then ipc_cmd -l off; else ipc_cmd -l on; fi
if [ "$(get_config IR)" = "no" ]; then ipc_cmd -i off; else ipc_cmd -i on; fi
if [ "$(get_config ROTATE)" = "no" ]; then ipc_cmd -r off; else ipc_cmd -r on; fi
case "$(get_config CRUISE)" in
    off) ipc_cmd -C off ;;
    presets) ipc_cmd -C on; sleep 0.5; ipc_cmd -C presets ;;
    360) ipc_cmd -C on; sleep 0.5; ipc_cmd -C 360 ;;
esac
