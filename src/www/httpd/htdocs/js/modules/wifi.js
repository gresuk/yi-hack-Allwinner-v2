var APP = APP || {};

APP.wifi = (function($) {

    function init() {
        $('#input-container').hide();
        registerEventHandler();
        updateWiFiPage();
    }

    function registerEventHandler() {
        $(document).on("click", '#button-save-wifi', function(e) {
            saveWiFi();
        });
        $(document).on("change", '#WIFI_ESSID', function(e) {
            toggleESSIDInput();
        });
    }

    function saveWiFi() {
        var saveStatusElem;
        let configs = {};

        saveStatusElem = $('#save-wifi-status');
        saveStatusElem.text("Збереження…");

        if ($('select[data-key="WIFI_ESSID"]').prop('value') == "Інша мережа…") {
            configs["WIFI_ESSID"] = $('input[type="text"][data-key="WIFI_ESSID_MANUAL"]').prop('value')
        } else {
            configs["WIFI_ESSID"] = $('select[data-key="WIFI_ESSID"]').prop('value');
        }
        configs["WIFI_PASSWORD"] = $('input[type="password"][data-key="WIFI_PASSWORD"]').prop('value');
        configs["WIFI_PASSWORD2"] = $('input[type="password"][data-key="WIFI_PASSWORD2"]').prop('value');

        if (configs["WIFI_ESSID"] == "") {
            saveStatusElem.text("Не збережено: назву мережі Wi-Fi не вказано.");
        } else if (configs["WIFI_PASSWORD"] == "") {
            saveStatusElem.text("Не збережено: пароль не вказано.");
        } else if (configs["WIFI_PASSWORD"] == "" || configs["WIFI_PASSWORD"] != configs["WIFI_PASSWORD2"]) {
            saveStatusElem.text("Не збережено: паролі не збігаються.");
        } else {
            var configData = JSON.stringify(configs);
            var escapedConfigData = configData.replace(/\\/g, "\\")
                .replace(/\\"/g, '\\"');

            $.ajax({
                type: "POST",
                url: 'cgi-bin/wifi.sh?action=save',
                data: escapedConfigData,
                dataType: "json",
                success: function(response) {
                    if (!response || !response.error) {
                        saveStatusElem.text("Не збережено: сталася помилка.");
                    } else if (response.error == "true") {
                        saveStatusElem.text("Not saved, " + (response.message || "невідома помилка") + ".");
                    } else {
                        saveStatusElem.text("Збережено");
                    }
                },
                error: function(response) {
                    saveStatusElem.text("Не вдалося зберегти налаштування");
                    console.log('error', response);
                }
            });
        }
    }

    function updateWiFiPage() {
        loadingStatusElem = $('#loading-wifi-status');
        loadingStatusElem.text("Завантаження…");

        $.ajax({
            type: "GET",
            url: 'cgi-bin/wifi.sh?action=scan',
            dataType: "json",
            success: function(data) {
                loadingStatusElem.fadeOut(500);

                /* the names are text of other networks: not inserted as HTML */
                var sel = $('<select data-key="WIFI_ESSID" id="WIFI_ESSID"></select>');
                for (var i = 0; i < data.wifi.length; i++) {
                    if (data.wifi[i].length > 0) {
                        sel.append($('<option></option>').attr('value', data.wifi[i]).text(data.wifi[i]));
                    }
                }
                sel.append($('<option value="Інша мережа…">Інша мережа…</option>'));
                $('#select-container').empty().append(sel);
            },
            error: function(response) {
                console.log('error', response);
            }
        });
    }

    function toggleESSIDInput() {
        if ($("#WIFI_ESSID option:selected" ).text() == "Інша мережа…") {
            $('#input-container').show();
        } else {
            $('#input-container').hide();
        }
    }

    return {
        init: init
    };

})(jQuery);