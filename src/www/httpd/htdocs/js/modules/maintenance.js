var APP = APP || {};

APP.maintenance = (function($) {

    var timeoutVar;

    function init() {
        registerEventHandler();
        setRebootStatus("Камера в мережі.");
        getFwStatus();
    }

    function registerEventHandler() {
        $(document).on("click", '#button-save', function(e) {
            saveConfig();
        });
        $(document).on("click", '#button-load', function(e) {
            loadConfig();
        });
        $(document).on("click", '#button-reboot', function(e) {
            rebootCamera();
        });
        $(document).on("click", '#button-reset', function(e) {
            resetCamera();
        });
        $(document).on("click", '#button-upgrade', function(e) {
            upgradeFirmware();
        });
    }

    function saveConfig() {
        $('#button-save').attr("disabled", true);
        var xhr = new XMLHttpRequest();
        xhr.open('GET', 'cgi-bin/save.sh', true);
        xhr.responseType = 'blob';
        xhr.onload = function(e) {
            if (xhr.status == 200) {
                var myBlob = xhr.response;
                var url = URL.createObjectURL(myBlob);
                var $a = $('<a />', {
                    'href': url,
                    'download': 'config.tar.bz2',
                    'text': "click"
                }).hide().appendTo("body")[0].click();
                URL.revokeObjectURL(url);
            }
        };
        xhr.send();
    }

    function loadConfig() {
        $('#button-load').attr("disabled", true);
        var fileSelect = document.getElementById('button-file');
        var files = fileSelect.files;
        var formData = new FormData();

        for (var i = 0; i < files.length; i++) {
            var file = files[i];
            formData.append('files[]', file, file.name);
        }

        var xhr = new XMLHttpRequest();
        xhr.open('POST', 'cgi-bin/load.sh', true);
        xhr.onload = function() {
            if (xhr.status === 200) {
                $('#button-load').attr("disabled", false);
            }
            var myText = xhr.response;
            $('#text-load').text(myText);
        };
        xhr.send(formData);
    }

    function rebootCamera() {
        var confirmation = confirm("Перезавантажити камеру?");
        if (confirmation) {
            $('#button-reboot').attr("disabled", true);
            $.ajax({
                type: "GET",
                url: 'cgi-bin/reboot.sh',
                dataType: "json",
                error: function(response) {
                    console.log('error', response);
                    $('#button-reboot').attr("disabled", false);
                },
                success: function(data) {
                    setRebootStatus("Камера перезавантажується.");
                    waitForBoot();
                },
                complete: function() {
                    $('#button-reboot').attr("disabled", false);
                }
            });
        }
    }

    function waitForBoot() {
        setInterval(function() {
            $.ajax({
                url: 'index.html',
                cache: false,
                success: function(data) {
                    setRebootStatus("Камера знову в мережі. Повертаємося на головну сторінку.");
                    $('#button-reboot').attr("disabled", false);
                    window.location.href = "index.html";
                },
                error: function(data) {
                    setRebootStatus("Очікуємо на повторне підключення камери.");
                },
                timeout: 3000,
            });
        }, 5000);
    }

    function resetCamera() {
        var confirmation = confirm("Скинути налаштування камери?");
        if (confirmation) {
            $('#button-reset').attr("disabled", true);
            $.ajax({
                type: "GET",
                url: 'cgi-bin/reset.sh',
                dataType: "json",
                error: function(response) {
                    console.log('error', response);
                },
                success: function(data) {
                    setResetStatus("Скидання завершено. Перезавантажте камеру.");
                },
                complete: function() {
                    $('#button-reset').attr("disabled", false);
                }
            });
        }
    }

    function upgradeFirmware() {
        $('#button-upgrade').attr("disabled", true);
        setFwStatus("Завантаження прошивки…");
        $.ajax({
            type: "GET",
            url: 'cgi-bin/fw_upgrade.sh?get=upgrade',
            error: function(response) {
                console.log('error', response);
            },
            success: function(response) {
                setFwStatus(response);
                /* otherwise it is an error and the camera doesn't reboot */
                if (response.indexOf("Завантаження завершено") == 0) waitForUpgrade();
            },
            complete: function () {
                $('#button-upgrade').attr("disabled", false);
            }
        });
    }

    function waitForUpgrade() {
        setInterval(function() {
            $.ajax({
                url: 'index.html',
                cache: false,
                success: function(data) {
                    setFwStatus("Виконується оновлення прошивки.");
                    $('#button-upgrade').attr("disabled", false);
                    window.location.href = "index.html";
                },
                error: function(data) {
                    setFwStatus("Очікуємо на повторне підключення камери...");
                },
                timeout: 3000,
            });
        }, 5000);
    }

    function setRebootStatus(text) {
        $('input[type="text"][data-key="STATUS"]').prop('value', text);
    }

    function setResetStatus(text) {
        $('input[type="text"][data-key="RESET"]').prop('value', text);
    }

    function setFwStatus(text) {
        $('input[type="text"][data-key="FW"]').prop('value', text);
    }

    function getFwStatus() {
        $.ajax({
            type: "GET",
            url: 'cgi-bin/fw_upgrade.sh?get=info',
            dataType: "json",
            error: function(response) {
                console.log('error', response);
                setFwStatus("Не вдалося отримати інформацію про прошивку");
            },
            success: function(data) {
                if (data.local_fw) {
                    setFwStatus("Встановлено: " + data.fw_version + " — доступна локальна версія на SD-картці");
                } else if (!data.latest_fw) {
                    setFwStatus("Встановлено: " + data.fw_version + " — остання версія недоступна");
                } else if (data.upgrade) {
                    setFwStatus("Встановлено: " + data.fw_version + " — доступна версія: " + data.latest_fw);
                } else {
                    setFwStatus("Встановлено: " + data.fw_version + " - Latest release: " + data.latest_fw + " (актуальна версія)");
                }
                if (!data.upgrade && !data.local_fw) {
                    $('#button-upgrade').attr("disabled", true);
                }
            }
        });
    }

    return {
        init: init
    };

})(jQuery);
