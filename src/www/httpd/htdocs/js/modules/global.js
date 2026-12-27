var APP = APP || {};

APP.global = (function($) {

    function init() {
        registerEventHandler();
        initPage();
    }

    function registerEventHandler() {
        $(document).on('click', 'html', function(e) {
            $('nav').removeClass('mobile');
        });

        $(document).on('click', '.nav-toggler', function(e) {
            $('nav').toggleClass('mobile');
            e.preventDefault();
            e.stopPropagation();
        });
    }

    function initPage() {
        var pageTitles = {
            status: "Стан системи", configurations: "Налаштування", configurations_onvif: "Налаштування ONVIF",
            camera_settings: "Параметри камери", eventsdir: "Події руху", eventsfile: "Запис події",
            live: "Перегляд наживо", maintenance: "Обслуговування", mqtt: "Налаштування MQTT",
            mqtt_adv: "Публікація MQTT та виявлення в Home Assistant", proxy: "Налаштування проксі",
            ptz: "Керування камерою", snapshot: "Знімок", speak: "Голосове сповіщення",
            static_ip: "Статична IP-адреса", timelapse: "Таймлапс", wifi: "Налаштування Wi-Fi", tz: "Часові пояси"
        };
        let currentPage = retrievePageFromUrl();
        if (!Object.prototype.hasOwnProperty.call(pageTitles, currentPage)) currentPage = "status";
        loadPage(currentPage);
        document.title = hostname + " — " + pageTitles[currentPage];
    }

    function retrievePageFromUrl() {
        let parsedUrl = new URL(window.location.href);

        return parsedUrl.searchParams.has("page") ? parsedUrl.searchParams.get("page") : 'status';
    }

    function loadPage(currentPage) {
        console.log("Current page: %s", currentPage);

        $.ajax({
            type: "GET",
            url: "pages/" + currentPage + ".html?nocache=" + Math.floor(Date.now() / 1000),
            success: function(data) {
                var translations = {
                    "and copy here.": "та скопіюйте його сюди.",
                    "Go to ": "Перейдіть на ",
                    " to see time-lapse video": ", щоб переглянути відео таймлапсу.",
                    "This change will take effect after the reboot of the camera.": "Зміни набудуть чинності після перезавантаження камери.",
                    "Reset to yi-hack default": "Скидання до стандартних налаштувань yi-hack",
                    "Online FW upgrade": "Оновлення прошивки через інтернет",
                    "Reset Камера": "Скинути налаштування камери",
                    "Перезавантажити Камера": "Перезавантажити камеру",
                    "MQTT for remote configuration": "MQTT для віддаленого налаштування",
                    "Retain for Виявлення звуку messages": "Зберігати повідомлення про виявлення звуку (retain)",
                    "Retain for Параметри камери": "Зберігати повідомлення про параметри камери (retain)",
                    "e.g. ": "наприклад: "
                };
                Object.keys(translations).forEach(function(source) {
                    data = data.split(source).join(translations[source]);
                });
                $('#container').html(data);
                initPageModule(currentPage);
            },
            timeout: 15000,
            error: function(response, textStatus) {
                console.log('Page load failed:', textStatus, response.status);
                var $container = $('#container').empty();
                var $message = $('<div>', {
                    'class': 'page-load-error',
                    'role': 'alert',
                    'aria-live': 'polite'
                });
                $('<h3>').text('Не вдалося завантажити сторінку').appendTo($message);
                $('<p>').text('Перевірте з’єднання з камерою та спробуйте ще раз.').appendTo($message);
                $('<button>', {
                    'type': 'button',
                    'class': 'button-primary'
                }).text('Спробувати ще раз').on('click', function() {
                    loadPage(currentPage);
                }).appendTo($message);
                $container.append($message);
            }
        });
    }

    function initPageModule(module) {
        if (APP.hasOwnProperty(module)) {
            APP[module].init();
        } else {
            console.log('module %s not registered', module);
        }
    }

    return {
        init: init
    };

})(jQuery);