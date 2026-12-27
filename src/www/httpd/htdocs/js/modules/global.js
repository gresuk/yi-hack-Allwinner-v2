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
        let currentPage = retrievePageFromUrl();
        loadPage(currentPage);
        //        $('#nav-title').text(hostname);
        var pageTitles = {
            status: "Стан системи",
            configurations: "Налаштування",
            configurations_onvif: "Налаштування ONVIF",
            camera_settings: "Параметри камери",
            eventsdir: "Події руху",
            eventsfile: "Запис події",
            live: "Перегляд наживо",
            maintenance: "Обслуговування",
            mqtt: "Налаштування MQTT",
            mqtt_adv: "MQTT Discovery",
            proxy: "Налаштування проксі",
            ptz: "Керування камерою",
            snapshot: "Знімок",
            speak: "Голосове сповіщення",
            static_ip: "Статична IP-адреса",
            timelapse: "Таймлапс",
            wifi: "Налаштування Wi-Fi"
        };
        document.title = hostname + " — " + (pageTitles[currentPage] || currentPage);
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
                $('#container').html(data);
                initPageModule(currentPage);
            },
            error: function(response) {
                console.log('error', response);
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