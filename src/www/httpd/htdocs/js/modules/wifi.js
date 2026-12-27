var APP = APP || {};

APP.wifi = (function($) {
    var scanRequest = null;
    var saveRequest = null;

    function init() {
        $('#input-container').hide();
        registerEventHandler();
        updateWiFiPage();
    }

    function registerEventHandler() {
        $(document).on("click", '#button-save-wifi', function() {
            saveWiFi();
        });
        $(document).on("change", '#WIFI_ESSID', function() {
            toggleESSIDInput();
        });
    }

    function saveWiFi() {
        var saveStatusElem = $('#save-wifi-status');
        var saveButton = $('#button-save-wifi');
        var selectedSSID = $('#WIFI_ESSID').val();
        var manualSSID = $('#WIFI_ESSID_MANUAL').val();
        var useManualSSID = !$('#WIFI_ESSID').length || selectedSSID === "Інша мережа…";
        var configs = {
            WIFI_ESSID: useManualSSID ? $.trim(manualSSID || '') : (selectedSSID || ''),
            WIFI_PASSWORD: $('#WIFI_PASSWORD').val() || '',
            WIFI_PASSWORD2: $('#WIFI_PASSWORD2').val() || ''
        };

        if (saveRequest) {
            return;
        }

        if (!configs.WIFI_ESSID) {
            saveStatusElem.text("Не збережено: назву мережі Wi-Fi не вказано.");
            return;
        }
        if (!configs.WIFI_PASSWORD) {
            saveStatusElem.text("Не збережено: пароль не вказано.");
            return;
        }
        if (configs.WIFI_PASSWORD !== configs.WIFI_PASSWORD2) {
            saveStatusElem.text("Не збережено: паролі не збігаються.");
            return;
        }

        saveStatusElem.text("Збереження…");
        saveButton.prop('disabled', true);

        saveRequest = $.ajax({
            type: "POST",
            url: 'cgi-bin/wifi.sh?action=save',
            data: JSON.stringify(configs),
            processData: false,
            contentType: 'application/json; charset=utf-8',
            dataType: "json",
            timeout: 20000
        }).done(function(response) {
            if (!response || response.error === undefined) {
                saveStatusElem.text("Не збережено: некоректна відповідь камери.");
            } else if (response.error === true || response.error === "true") {
                saveStatusElem.text("Не збережено: " + (response.message || "невідома помилка") + ".");
            } else {
                saveStatusElem.text("Збережено. Зміни набудуть чинності після перезавантаження камери.");
            }
        }).fail(function(xhr, status) {
            saveStatusElem.text(status === 'timeout' ?
                "Час очікування вичерпано. Перевірте стан камери та спробуйте ще раз." :
                "Не вдалося зберегти налаштування.");
            console.log('Wi-Fi save failed:', status, xhr && xhr.status);
        }).always(function() {
            saveRequest = null;
            saveButton.prop('disabled', false);
        });
    }

    function updateWiFiPage() {
        var loadingStatusElem = $('#loading-wifi-status');
        var selectContainer = $('#select-container');
        loadingStatusElem.text("Пошук мереж Wi-Fi…").show();

        if (scanRequest) {
            scanRequest.abort();
        }

        scanRequest = $.ajax({
            type: "GET",
            url: 'cgi-bin/wifi.sh?action=scan',
            dataType: "json",
            timeout: 25000,
            cache: false
        }).done(function(data) {
            var networks = data && $.isArray(data.wifi) ? data.wifi : [];
            var sel = $('<select data-key="WIFI_ESSID" id="WIFI_ESSID"></select>');

            var validNetworkCount = 0;
            networks.forEach(function(ssid) {
                if (typeof ssid === 'string' && ssid.length > 0) {
                    sel.append($('<option></option>').val(ssid).text(ssid));
                    validNetworkCount++;
                }
            });
            sel.append($('<option></option>').val("Інша мережа…").text("Інша мережа…"));
            selectContainer.empty().append(sel);

            if (validNetworkCount === 0) {
                sel.val("Інша мережа…");
                $('#input-container').show();
                loadingStatusElem.text("Мережі не знайдено. Введіть назву вручну.").show();
            } else {
                $('#input-container').hide();
                loadingStatusElem.text("Виберіть мережу Wi-Fi зі списку.").fadeOut(250);
            }
        }).fail(function(xhr, status) {
            if (status === 'abort') {
                return;
            }
            selectContainer.empty();
            $('#input-container').show();
            loadingStatusElem.text(status === 'timeout' ?
                "Пошук мереж триває надто довго. Введіть назву мережі вручну." :
                "Не вдалося просканувати Wi-Fi. Введіть назву мережі вручну.");
            console.log('Wi-Fi scan failed:', status, xhr && xhr.status);
        }).always(function() {
            scanRequest = null;
        });
    }

    function toggleESSIDInput() {
        var useManualSSID = $('#WIFI_ESSID').val() === "Інша мережа…";
        $('#input-container').toggle(useManualSSID);
    }

    return {
        init: init
    };

})(jQuery);
