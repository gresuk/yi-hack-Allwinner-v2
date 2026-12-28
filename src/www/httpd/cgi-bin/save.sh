#!/bin/sh

# Use a private, unique directory so concurrent downloads cannot overwrite
# each other.
umask 077
CONF_DIR="/tmp/sd/yi-hack/etc"
# mkdir instead of mktemp: the applet may be missing in the stock busybox.
TMP_DIR="/tmp/yi-temp-save.$$"
mkdir "$TMP_DIR" || exit 1
ARCHIVE="$TMP_DIR/config.tar.bz2"

(
    cd "$CONF_DIR" || exit 1
    set -- *.conf
    [ -f "$1" ] || exit 1
    if [ -f hostname ]; then
        set -- "$@" hostname
    fi
    # Separate steps: the stock tar may not be able to compress on create.
    tar cf "$TMP_DIR/config.tar" "$@" && bzip2 "$TMP_DIR/config.tar"
) || {
    rm -rf "$TMP_DIR"
    exit 1
}

printf "Content-type: application/octet-stream\r\n\r\n"
cat "$ARCHIVE"
RESULT=$?
rm -rf "$TMP_DIR"
exit "$RESULT"
