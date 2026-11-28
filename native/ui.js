// ui.js — native-only markup hooks for the app (Phase 5 design pass).
// Runs (defer) after the page is parsed and before the game module, only
// inside the iOS/Android app. Everything it adds is styled by native/app.css
// under html[data-platform="ios"|"android"]; the website never loads it.
//
// It adds:
//   - a bottom tab bar: Play · Daily · Stats · Settings
//   - a compact header on the play screen (back · level · pause · more)
//   - a "how to play" round button on home
//   - Settings as a full page with extra rows (haptics, appearance, language)
// and drives the game only through its existing buttons and routes.
(function () {
    'use strict';

    var Cap = window.Capacitor;
    if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

    var platform = Cap.getPlatform();
    var root = document.documentElement;
    var $ = function (s, r) { return (r || document).querySelector(s); };

    // ------------------------------------------------------------------
    // Strings the website doesn't have (the game's own keys are reused
    // through data-i18n wherever possible)
    // ------------------------------------------------------------------
    var STR = {
        en: { kofi: "Support on Ko-fi", thisMonth: "{t} this month", last10: "Last 10 games", cleanSolve: "Clean solve.", perfectN: "{n} with no mistakes", nOfM: "{n} of {m}", todayPuzzle: "Today’s puzzle", hintOf: "Hint {a} of {b}", hintWhere: "Row {r} · Column {c}", hintShow: "Show cell", hintPlace: "Place {n}", hintT_wrong: "Wrong number", hintT_naked: "Naked single", hintT_hidden: "Hidden single", hintT_advanced: "Advanced step", hintT_reveal: "Revealed", dataDesc: "Progress is stored only on this device. Export it to back it up or move it to another device.", exportFail: "Couldn't export your progress", game: 'Game', feel: 'Feel', haptics: platform === 'android' ? 'Vibration' : 'Haptics', hapticsD: 'Vibrate on moves, mistakes and wins', appearance: platform === 'android' ? 'Theme' : 'Appearance', language: 'Language', light: 'Light', dark: 'Dark', back: 'Back', more: 'More', kofiAskTitle: 'Enjoying Sudoku?', kofiAskText: "It's free, with no ads and no tracking. If you'd like to support it, you can buy me a coffee on Ko-fi.", kofiNever: "Don't show this again", notNow: 'Not now', updTitle: "Updates", updLatest: "Up to date", updAvailable: "Version {v} is available", updChecking: "Checking for updates…", updInstall: "Install", updInstalling: "Downloading… {p}%", updPerm: "Allow installs from Sudoku in the settings that just opened, then tap Install again.", updError: "Update failed: {m}", updCheck: "Check", updFoot: "From the Sudoku releases on GitHub, checked against the published SHA-256. Your games and stats are kept." },
        it: { kofi: "Sostienimi su Ko-fi", thisMonth: "{t} questo mese", last10: "Ultime 10 partite", cleanSolve: "Senza errori.", perfectN: "{n} senza errori", nOfM: "{n} su {m}", todayPuzzle: "Il puzzle di oggi", hintOf: "Aiuto {a} di {b}", hintWhere: "Riga {r} · Colonna {c}", hintShow: "Mostra cella", hintPlace: "Inserisci {n}", hintT_wrong: "Numero sbagliato", hintT_naked: "Singolo nudo", hintT_hidden: "Singolo nascosto", hintT_advanced: "Passo avanzato", hintT_reveal: "Rivelato", dataDesc: "I progressi sono salvati solo su questo dispositivo. Esportali per farne un backup o spostarli su un altro dispositivo.", exportFail: "Esportazione non riuscita", game: 'Gioco', feel: 'Sensazioni', haptics: 'Vibrazione', hapticsD: 'Vibra a ogni mossa, errore e vittoria', appearance: platform === 'android' ? 'Tema' : 'Aspetto', language: 'Lingua', light: 'Chiaro', dark: 'Scuro', back: 'Indietro', more: 'Altro', kofiAskTitle: 'Ti piace Sudoku?', kofiAskText: 'È gratis, senza pubblicità e senza tracciamento. Se vuoi sostenerlo, puoi offrirmi un caffè su Ko-fi.', kofiNever: 'Non mostrare più', notNow: 'Non ora', updTitle: "Aggiornamenti", updLatest: "Aggiornata", updAvailable: "È disponibile la versione {v}", updChecking: "Controllo degli aggiornamenti…", updInstall: "Installa", updInstalling: "Download in corso… {p}%", updPerm: "Consenti le installazioni da Sudoku nelle impostazioni appena aperte, poi tocca di nuovo Installa.", updError: "Aggiornamento non riuscito: {m}", updCheck: "Controlla", updFoot: "Dalle release di Sudoku su GitHub, verificate con il SHA-256 pubblicato. Partite e statistiche restano." },
        fr: { kofi: "Me soutenir sur Ko-fi", thisMonth: "{t} ce mois-ci", last10: "10 dernières parties", cleanSolve: "Sans faute.", perfectN: "{n} sans erreur", nOfM: "{n} sur {m}", todayPuzzle: "Le puzzle du jour", hintOf: "Indice {a} sur {b}", hintWhere: "Ligne {r} · Colonne {c}", hintShow: "Montrer la case", hintPlace: "Placer {n}", hintT_wrong: "Mauvais chiffre", hintT_naked: "Singleton nu", hintT_hidden: "Singleton caché", hintT_advanced: "Étape avancée", hintT_reveal: "Révélé", dataDesc: "La progression est enregistrée uniquement sur cet appareil. Exporte-la pour la sauvegarder ou la transférer sur un autre appareil.", exportFail: "Échec de l'export", game: 'Jeu', feel: 'Ressenti', haptics: 'Vibrations', hapticsD: 'Vibre à chaque coup, erreur et victoire', appearance: platform === 'android' ? 'Thème' : 'Apparence', language: 'Langue', light: 'Clair', dark: 'Sombre', back: 'Retour', more: 'Plus', kofiAskTitle: 'Tu aimes Sudoku ?', kofiAskText: "Il est gratuit, sans pub ni pistage. Si tu veux le soutenir, tu peux m'offrir un café sur Ko-fi.", kofiNever: 'Ne plus afficher', notNow: 'Plus tard', updTitle: "Mises à jour", updLatest: "À jour", updAvailable: "La version {v} est disponible", updChecking: "Recherche de mises à jour…", updInstall: "Installer", updInstalling: "Téléchargement… {p} %", updPerm: "Autorise les installations depuis Sudoku dans les réglages qui viennent de s’ouvrir, puis touche de nouveau Installer.", updError: "Échec de la mise à jour : {m}", updCheck: "Vérifier", updFoot: "Depuis les versions de Sudoku sur GitHub, vérifiées avec le SHA-256 publié. Tes parties et statistiques sont conservées." },
        de: { kofi: "Auf Ko-fi unterstützen", thisMonth: "{t} diesen Monat", last10: "Letzte 10 Spiele", cleanSolve: "Fehlerfrei.", perfectN: "{n} ohne Fehler", nOfM: "{n} von {m}", todayPuzzle: "Rätsel des Tages", hintOf: "Tipp {a} von {b}", hintWhere: "Zeile {r} · Spalte {c}", hintShow: "Feld zeigen", hintPlace: "{n} setzen", hintT_wrong: "Falsche Zahl", hintT_naked: "Nackter Einer", hintT_hidden: "Versteckter Einer", hintT_advanced: "Fortgeschrittener Schritt", hintT_reveal: "Aufgedeckt", dataDesc: "Der Fortschritt wird nur auf diesem Gerät gespeichert. Exportiere ihn als Sicherung oder für ein anderes Gerät.", exportFail: "Export fehlgeschlagen", game: 'Spiel', feel: 'Gefühl', haptics: 'Vibration', hapticsD: 'Vibriert bei Zügen, Fehlern und Siegen', appearance: platform === 'android' ? 'Design' : 'Darstellung', language: 'Sprache', light: 'Hell', dark: 'Dunkel', back: 'Zurück', more: 'Mehr', kofiAskTitle: 'Gefällt dir Sudoku?', kofiAskText: 'Es ist kostenlos, ohne Werbung und ohne Tracking. Wenn du es unterstützen möchtest, kannst du mir auf Ko-fi einen Kaffee spendieren.', kofiNever: 'Nicht mehr anzeigen', notNow: 'Später', updTitle: "Updates", updLatest: "Aktuell", updAvailable: "Version {v} ist verfügbar", updChecking: "Suche nach Updates…", updInstall: "Installieren", updInstalling: "Wird geladen… {p} %", updPerm: "Erlaube Installationen von Sudoku in den gerade geöffneten Einstellungen und tippe dann erneut auf Installieren.", updError: "Update fehlgeschlagen: {m}", updCheck: "Prüfen", updFoot: "Aus den Sudoku-Releases auf GitHub, geprüft mit der veröffentlichten SHA-256. Spiele und Statistiken bleiben erhalten." },
        es: { kofi: "Apóyame en Ko-fi", thisMonth: "{t} este mes", last10: "Últimas 10 partidas", cleanSolve: "Sin errores.", perfectN: "{n} sin errores", nOfM: "{n} de {m}", todayPuzzle: "El puzle de hoy", hintOf: "Pista {a} de {b}", hintWhere: "Fila {r} · Columna {c}", hintShow: "Mostrar celda", hintPlace: "Colocar {n}", hintT_wrong: "Número incorrecto", hintT_naked: "Single desnudo", hintT_hidden: "Single oculto", hintT_advanced: "Paso avanzado", hintT_reveal: "Revelado", dataDesc: "El progreso se guarda solo en este dispositivo. Expórtalo para hacer una copia o pasarlo a otro dispositivo.", exportFail: "No se pudo exportar", game: 'Juego', feel: 'Sensaciones', haptics: 'Vibración', hapticsD: 'Vibra con cada jugada, error y victoria', appearance: platform === 'android' ? 'Tema' : 'Apariencia', language: 'Idioma', light: 'Claro', dark: 'Oscuro', back: 'Atrás', more: 'Más', kofiAskTitle: '¿Te gusta Sudoku?', kofiAskText: 'Es gratis, sin anuncios ni rastreo. Si quieres apoyarlo, puedes invitarme a un café en Ko-fi.', kofiNever: 'No volver a mostrar', notNow: 'Ahora no', updTitle: "Actualizaciones", updLatest: "Al día", updAvailable: "Está disponible la versión {v}", updChecking: "Buscando actualizaciones…", updInstall: "Instalar", updInstalling: "Descargando… {p}%", updPerm: "Permite las instalaciones desde Sudoku en los ajustes que se acaban de abrir y vuelve a tocar Instalar.", updError: "La actualización falló: {m}", updCheck: "Buscar", updFoot: "Desde las versiones de Sudoku en GitHub, comprobadas con el SHA-256 publicado. Tus partidas y estadísticas se conservan." },
        ja: { kofi: "Ko-fiで応援する", thisMonth: "今月 {t}", last10: "直近10ゲーム", cleanSolve: "ノーミス。", perfectN: "ノーミス {n}回", nOfM: "{n} / {m}", todayPuzzle: "今日のパズル", hintOf: "ヒント {a}/{b}", hintWhere: "{r}行目・{c}列目", hintShow: "マスを表示", hintPlace: "{n}を置く", hintT_wrong: "間違った数字", hintT_naked: "ネイキッドシングル", hintT_hidden: "ヒドゥンシングル", hintT_advanced: "上級テクニック", hintT_reveal: "公開", dataDesc: "進行状況はこの端末にだけ保存されます。バックアップや別の端末への移行にはエクスポートしてください。", exportFail: "エクスポートできませんでした", game: 'ゲーム', feel: '操作感', haptics: platform === 'android' ? 'バイブレーション' : '触覚フィードバック', hapticsD: '入力・ミス・クリア時に振動', appearance: platform === 'android' ? 'テーマ' : '外観', language: '言語', light: 'ライト', dark: 'ダーク', back: '戻る', more: 'その他', kofiAskTitle: 'Sudokuを楽しんでいますか？', kofiAskText: '無料で、広告もトラッキングもありません。応援していただけるなら、Ko-fiでコーヒーをおごってください。', kofiNever: '今後表示しない', notNow: 'あとで', updTitle: "アップデート", updLatest: "最新です", updAvailable: "バージョン {v} が利用できます", updChecking: "アップデートを確認中…", updInstall: "インストール", updInstalling: "ダウンロード中… {p}%", updPerm: "開いた設定でSudokuからのインストールを許可し、もう一度「インストール」をタップしてください。", updError: "アップデートに失敗しました: {m}", updCheck: "確認", updFoot: "GitHubのSudokuリリースから配布され、公開されたSHA-256で検証されます。ゲームと統計は残ります。" },
    };
    var LANG_NAMES = { en: 'English', it: 'Italiano', fr: 'Français', de: 'Deutsch', es: 'Español', ja: '日本語' };
    function s(key) {
        var lang = root.getAttribute('lang') || 'en';
        return (STR[lang] || STR.en)[key] || STR.en[key];
    }
    function fmt(key, vars) {
        return s(key).replace(/\{(\w+)\}/g, function (_, k) { return vars[k]; });
    }

    // The game's own translations, read through hidden data-i18n spans
    // (the game fills every [data-i18n] when the language loads or changes)
    var GAME_KEYS = ['not-played', 'win-title', 'best', 'points', 'games-won', 'win-rate', 'best-time', 'avg-time', 'best-score', 'cur-streak', 'perfect-wins', 'win-tag'];
    var gameText = document.createElement('div');
    gameText.hidden = true;
    GAME_KEYS.forEach(function (k) {
        var sp = document.createElement('span');
        sp.setAttribute('data-i18n', k);
        gameText.appendChild(sp);
    });
    document.body.appendChild(gameText);
    function g(key) {
        var sp = gameText.querySelector('[data-i18n="' + key + '"]');
        return (sp && sp.textContent) || key;
    }

    function el(html) {
        var t = document.createElement('template');
        t.innerHTML = html.trim();
        return t.content.firstElementChild;
    }
    var ICON = {
        play: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
        daily: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
        stats: '<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
        settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
        back: platform === 'android'
            ? '<svg viewBox="0 0 24 24"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>'
            : '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
        more: platform === 'android'
            ? '<svg viewBox="0 0 24 24" class="fill"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>'
            : '<svg viewBox="0 0 24 24" class="fill"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
        pause: '<svg viewBox="0 0 24 24" class="i-pause"><path d="M9 6v12M15 6v12"/></svg><svg viewBox="0 0 24 24" class="i-play"><path d="M8 5.5v13l10-6.5z"/></svg>',
        help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.2-2.4 3.6M12 17.2h.01"/></svg>',
        haptics: '<svg viewBox="0 0 24 24"><rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4 8v8M20 8v8"/></svg>',
        appearance: '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
        kofi: '<svg viewBox="0 0 24 24"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M7.5 3.5c0 1 1 1.5 1 2.5M11.5 3.5c0 1 1 1.5 1 2.5"/></svg>',
        external: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
        language: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
        autoCheck: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16.5 9"/></svg>',
        mistakeLimit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>',
        highlightArea: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
        highlightSame: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M13.5 7h7M3.5 17h7"/></svg>',
        highlightDup: '<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/></svg>',
        autoNotes: '<svg viewBox="0 0 24 24"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="m14.5 5.5 3 3"/></svg>',
        timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
        sound: '<svg viewBox="0 0 24 24"><path d="M3 12h2l2-6 3 12 3-15 3 15 2-6h3"/></svg>',
        update: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/></svg>',
        chevron: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
    };

    // ------------------------------------------------------------------
    // Settings opens as a page, not a modal: a modal dialog would make the
    // tab bar inert. Only #dlg-settings is affected.
    // ------------------------------------------------------------------
    var showModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () {
        if (this.id === 'dlg-settings') return this.show();
        return showModal.apply(this, arguments);
    };

    function settingsDialog() { return $('#dlg-settings'); }
    function closeSettings() {
        var d = settingsDialog();
        if (d && d.open) d.close();
    }
    function routeNow() {
        return location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
    }

    // ------------------------------------------------------------------
    // Tab bar
    // ------------------------------------------------------------------
    var tabs = [
        { id: 'home', href: '#/', icon: ICON.play, i18n: 'play' },
        { id: 'daily', href: '#/daily', icon: ICON.daily, i18n: 'nav-daily' },
        { id: 'stats', href: '#/stats', icon: ICON.stats, i18n: 'nav-stats' },
        { id: 'settings', href: null, icon: ICON.settings, i18n: 'settings' },
    ];
    var bar = el('<nav class="tabbar" aria-label="Tabs"></nav>');
    tabs.forEach(function (t) {
        var item = el(
            '<button type="button" class="tabbar__item" data-tab="' + t.id + '">' +
                '<span class="tabbar__icon" aria-hidden="true">' + t.icon + '</span>' +
                '<span class="tabbar__label" data-i18n="' + t.i18n + '"></span>' +
            '</button>',
        );
        item.addEventListener('click', function () {
            if (t.id === 'settings') {
                if (!settingsDialog().open) $('#open-settings').click();
                syncTabs();
                return;
            }
            closeSettings();
            if (routeNow() !== t.id) location.hash = t.href;
            else window.scrollTo({ top: 0, behavior: 'smooth' });
            syncTabs();
        });
        bar.appendChild(item);
    });
    document.body.appendChild(bar);

    function syncTabs() {
        var current = settingsDialog().open ? 'settings' : routeNow();
        if (current === 'settings' && window.SudokuNative) {
            $('#set-haptics').checked = window.SudokuNative.hapticsEnabled();
        }
        document.body.classList.toggle('settings-open', current === 'settings');
        bar.querySelectorAll('.tabbar__item').forEach(function (b) {
            var on = b.dataset.tab === current;
            b.classList.toggle('active', on);
            if (on) b.setAttribute('aria-current', 'page');
            else b.removeAttribute('aria-current');
        });
    }
    addEventListener('hashchange', function () {
        closeSettings();
        syncTabs();
    });
    new MutationObserver(syncTabs).observe(settingsDialog(), { attributes: true, attributeFilter: ['open'] });

    // ------------------------------------------------------------------
    // Home: round "how to play" button, top right
    // ------------------------------------------------------------------
    // home title on one line: "Sudoku" with an accent full stop, no byline
    var homeTitle = $('.home__intro .title');
    if (homeTitle) homeTitle.innerHTML = 'Sudoku<span class="accent">.</span>';

    var homeHelp = el('<button type="button" class="glass-btn home__help" data-i18n-label="rules-title">' + ICON.help + '</button>');
    homeHelp.addEventListener('click', function () { $('#open-rules').click(); });
    $('#screen-home').prepend(homeHelp);

    // ------------------------------------------------------------------
    // Play: compact header (back · level + points · pause · more)
    // ------------------------------------------------------------------
    var playbar = el(
        '<header class="playbar">' +
            '<button type="button" class="glass-btn playbar__back">' + ICON.back + '</button>' +
            '<div class="playbar__title"><b id="pb-level"></b><small id="pb-score"></small></div>' +
            '<div class="playbar__end">' +
                '<button type="button" class="glass-btn playbar__pause" data-i18n-label="pause">' + ICON.pause + '</button>' +
                '<button type="button" class="glass-btn playbar__more">' + ICON.more + '</button>' +
            '</div>' +
        '</header>',
    );
    playbar.querySelector('.playbar__back').addEventListener('click', function () {
        window.dispatchEvent(new Event('pagehide')); // the game saves on pagehide
        location.hash = '#/';
    });
    playbar.querySelector('.playbar__pause').addEventListener('click', function () { $('#pause').click(); });
    playbar.querySelector('.playbar__more').addEventListener('click', function () { $('#play-new').click(); });
    // on <body>, not in the screen: the screen's entry animation uses a
    // transform, which would break position: fixed
    document.body.appendChild(playbar);

    // mirror the game's HUD into the header
    function syncPlaybar() {
        $('#pb-level').textContent = $('#hud-level').textContent;
        $('#pb-score').textContent = $('#hud-score').textContent + ' ' + g('points');
        playbar.querySelector('.playbar__pause').classList.toggle('is-paused', $('#pause').classList.contains('is-paused'));
        playbar.querySelector('.playbar__back').setAttribute('aria-label', s('back'));
        playbar.querySelector('.playbar__more').setAttribute('aria-label', s('more'));
    }
    var hudObserver = new MutationObserver(syncPlaybar);
    ['#hud-level', '#hud-score'].forEach(function (sel) {
        hudObserver.observe($(sel), { childList: true, characterData: true, subtree: true });
    });
    hudObserver.observe($('#pause'), { attributes: true, attributeFilter: ['class'] });

    // ------------------------------------------------------------------
    // Settings page: section labels + Feel rows (haptics, appearance, language)
    // ------------------------------------------------------------------
    var dlg = settingsDialog();
    // the game closes a dialog when its backdrop (the <dialog> itself) is
    // tapped; as a full page there is no backdrop, so ignore those taps
    dlg.addEventListener('click', function (e) {
        if (e.target === dlg) e.stopImmediatePropagation();
    }, true);
    var list = $('#settings-list', dlg);
    var gameLabel = el('<h3 class="label native-label" data-native="game"></h3>');
    list.before(gameLabel);

    // icons in front of the game's own toggles (the game rebuilds the list
    // every time Settings opens)
    function decorateToggles() {
        list.querySelectorAll('label.toggle').forEach(function (label) {
            if (label.querySelector('.native-icon')) return;
            var key = (label.getAttribute('for') || '').replace(/^set-/, '');
            if (!ICON[key]) return;
            label.prepend(el('<span class="native-icon" data-icon="' + key + '">' + ICON[key] + '</span>'));
        });
    }
    new MutationObserver(decorateToggles).observe(list, { childList: true });

    var feel = el(
        '<div class="native-feel">' +
            '<h3 class="label native-label" data-native="feel"></h3>' +
            '<ul class="toggles native-rows">' +
                '<li><label class="toggle" for="set-haptics">' +
                    '<span class="native-icon" data-icon="haptics">' + ICON.haptics + '</span>' +
                    '<span class="toggle__text"><span data-native="haptics"></span><small data-native="hapticsD"></small></span>' +
                    '<input type="checkbox" id="set-haptics" />' +
                    '<span class="switch" aria-hidden="true"></span>' +
                '</label></li>' +
                '<li><button type="button" class="toggle native-row" id="set-appearance">' +
                    '<span class="native-icon" data-icon="appearance">' + ICON.appearance + '</span>' +
                    '<span class="toggle__text"><span data-native="appearance"></span></span>' +
                    '<span class="native-value" id="appearance-value"></span>' +
                    '<span class="native-chevron">' + ICON.chevron + '</span>' +
                '</button></li>' +
                '<li><label class="toggle native-row" for="set-language">' +
                    '<span class="native-icon" data-icon="language">' + ICON.language + '</span>' +
                    '<span class="toggle__text"><span data-native="language"></span></span>' +
                    '<span class="native-value" id="language-value"></span>' +
                    '<span class="native-chevron">' + ICON.chevron + '</span>' +
                    '<select id="set-language" class="native-select"></select>' +
                '</label></li>' +
            '</ul>' +
        '</div>',
    );
    list.after(feel);

    // "Support on Ko-fi": opens in the in-app browser (Custom Tab / Safari
    // view) via @capacitor/browser, never inside the game's WebView
    var support = el(
        '<div class="native-feel native-support">' +
            '<h3 class="label native-label" data-native="more"></h3>' +
            '<ul class="toggles native-rows">' +
                '<li><a class="toggle native-row" id="set-kofi" href="https://ko-fi.com/egenesio" rel="noopener">' +
                    '<span class="native-icon" data-icon="kofi">' + ICON.kofi + '</span>' +
                    '<span class="toggle__text"><span data-native="kofi"></span><small>ko-fi.com/egenesio</small></span>' +
                    '<span class="native-chevron native-external">' + ICON.external + '</span>' +
                '</a></li>' +
            '</ul>' +
        '</div>',
    );
    feel.after(support);
    $('#set-kofi', support).addEventListener('click', function (e) {
        var Browser = Cap.Plugins.Browser;
        if (!Browser) return; // let the link open normally
        e.preventDefault();
        var url = this.href;
        Browser.open({ url: url }).catch(function () { location.href = url; });
    });

    // ------------------------------------------------------------------
    // In-app updates (Android, GitHub build only: the ApkInstaller plugin is
    // registered only in the "github" flavor; see ApkInstallerPlugin.java).
    // Asks GitHub for the latest release of this repo; when its version is
    // newer, the APK is downloaded, checked against the SHA-256 GitHub
    // publishes for it, and handed to Android's installer, which asks the
    // player to confirm. Checks on launch and resume, at most every 6 hours.
    // ------------------------------------------------------------------
    if (platform === 'android' && Cap.isPluginAvailable && Cap.isPluginAvailable('ApkInstaller')) (function () {
        var Installer = Cap.Plugins.ApkInstaller;
        var AppP = Cap.Plugins.App;
        var LATEST = 'https://api.github.com/repos/acrazypie/sudoku-mobile/releases/latest';
        var LAST_CHECK = 'native:update-check';
        var FOUND = 'native:update-found'; // what that check found (JSON), so a recent check is still shown
        var SIX_HOURS = 6 * 3600 * 1000;
        var st = { kind: 'idle' };
        var installed = null;

        var row = el(
            '<li><div class="toggle native-row" id="set-update">' +
                '<span class="native-icon" data-icon="update">' + ICON.update + '</span>' +
                '<span class="toggle__text"><span class="upd__title"></span><small class="upd__hint"></small></span>' +
                '<button type="button" class="btn upd__btn"></button>' +
            '</div></li>',
        );
        $('.native-rows', support).appendChild(row);
        var title = $('.upd__title', row);
        var hint = $('.upd__hint', row);
        var btn = $('.upd__btn', row);
        var tab = bar.querySelector('[data-tab="settings"]');

        function parse(v) {
            var m = /^v?(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(v).trim());
            return m ? [+m[1], +m[2], +(m[3] || 0)] : null;
        }
        function newer(a, b) {
            a = parse(a); b = parse(b);
            if (!a || !b) return false;
            for (var i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
            return false;
        }
        // the release's APK and its published checksum; none → nothing offered
        function fromRelease(r) {
            if (!r || r.draft || r.prerelease) return null;
            var apk = (r.assets || []).filter(function (a) { return /^sudoku-[\w.-]*\.apk$/.test(a.name); })[0];
            if (!apk || apk.browser_download_url.indexOf('https://') !== 0) return null;
            var d = /^sha256:([0-9a-f]{64})$/i.exec(apk.digest || '');
            if (!d) return null;
            return { version: r.tag_name.replace(/^v/, ''), url: apk.browser_download_url, name: apk.name, sha256: d[1].toLowerCase(), size: apk.size || 0 };
        }

        function render() {
            var k = st.kind;
            title.textContent =
                k === 'latest' ? s('updLatest')
                : k === 'available' || k === 'perm' ? fmt('updAvailable', { v: st.update.version })
                : k === 'installing' ? fmt('updInstalling', { p: st.total ? Math.round((st.received / st.total) * 100) : 0 })
                : k === 'error' ? fmt('updError', { m: st.message })
                : s('updChecking');
            hint.textContent = k === 'perm' ? s('updPerm') : (installed ? 'v' + installed + ' · ' : '') + s('updFoot');
            btn.hidden = k === 'installing';
            btn.disabled = k === 'idle' || k === 'checking';
            var install = k === 'available' || k === 'perm';
            btn.textContent = install ? s('updInstall') : s('updCheck');
            btn.classList.toggle('btn--ghost', !install);
            row.classList.toggle('has-update', install);
            if (tab) tab.classList.toggle('has-update', install || k === 'installing');
        }
        function set(next) { st = next; render(); }

        async function check() {
            set({ kind: 'checking' });
            var ctrl = new AbortController();
            var timer = setTimeout(function () { ctrl.abort(); }, 15000);
            try {
                if (!installed) installed = (await AppP.getInfo()).version;
                var res = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' }, signal: ctrl.signal });
                if (!res.ok) throw new Error('GitHub ' + res.status);
                var u = fromRelease(await res.json());
                window.SudokuStorage.setItem(LAST_CHECK, String(Date.now()));
                window.SudokuStorage.setItem(FOUND, u ? JSON.stringify(u) : '');
                show(u);
            } catch (e) {
                set({ kind: 'error', message: ctrl.signal.aborted ? 'no answer from GitHub' : (e && e.message) || 'offline' });
            } finally {
                clearTimeout(timer);
            }
        }
        function show(u) {
            set(u && newer(u.version, installed) ? { kind: 'available', update: u } : { kind: 'latest' });
        }
        async function maybeCheck() {
            var last = +window.SudokuStorage.getItem(LAST_CHECK) || 0;
            if (Date.now() - last > SIX_HOURS) return check();
            if (st.kind !== 'idle' && st.kind !== 'latest') return; // keep what's on screen
            // checked recently: show what that check found, against the version installed now
            try { if (!installed) installed = (await AppP.getInfo()).version; } catch (e) {}
            var u = null;
            try { u = JSON.parse(window.SudokuStorage.getItem(FOUND) || 'null'); } catch (e) {}
            show(u);
        }

        async function install() {
            var u = st.update;
            try {
                if (!(await Installer.canInstall()).allowed) {
                    set({ kind: 'perm', update: u });
                    await Installer.openInstallSettings();
                    return;
                }
                set({ kind: 'installing', update: u, received: 0, total: u.size });
                var sub = await Installer.addListener('progress', function (p) {
                    if (st.kind === 'installing') set({ kind: 'installing', update: u, received: p.received, total: p.total || st.total });
                });
                try {
                    await Installer.install({ url: u.url, sha256: u.sha256, fileName: u.name });
                } finally {
                    sub.remove();
                }
                set({ kind: 'available', update: u }); // the installer is open; if cancelled, it can be retried
            } catch (e) {
                set({ kind: 'error', message: (e && e.message) || 'the update failed' });
            }
        }

        btn.addEventListener('click', function (e) {
            e.preventDefault();
            if (st.kind === 'available' || st.kind === 'perm') install();
            else check();
        });
        new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
        window.SudokuStorage.ready.then(function () {
            render();
            maybeCheck();
        });
        if (AppP) AppP.addListener('resume', maybeCheck);
    })();

    var hapticsBox = $('#set-haptics', feel);
    hapticsBox.addEventListener('change', function () {
        if (window.SudokuNative) {
            window.SudokuNative.setHapticsEnabled(hapticsBox.checked);
            if (hapticsBox.checked) window.SudokuNative.place();
        }
    });

    // the game's theme button is hidden in the app; pass it this row's
    // position so its circular reveal starts where the user tapped
    $('#set-appearance', feel).addEventListener('click', function (e) {
        var r = e.currentTarget.getBoundingClientRect();
        $('#theme-toggle').dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            clientX: e.clientX || r.right - 40,
            clientY: e.clientY || r.top + r.height / 2,
        }));
    });

    var select = $('#set-language', feel);
    Object.keys(LANG_NAMES).forEach(function (code) {
        var o = document.createElement('option');
        o.value = code;
        o.textContent = LANG_NAMES[code];
        select.appendChild(o);
    });
    select.addEventListener('change', function () {
        var li = $('#lang-menu li[data-lang="' + select.value + '"]');
        if (li) li.click();
    });

    function syncSettingsText() {
        document.querySelectorAll('[data-native]').forEach(function (n) {
            n.textContent = s(n.getAttribute('data-native'));
        });
        var dark = root.getAttribute('data-theme') !== 'light';
        $('#appearance-value').textContent = s(dark ? 'dark' : 'light');
        var lang = root.getAttribute('lang') || 'en';
        select.value = lang;
        $('#language-value').textContent = LANG_NAMES[lang] || lang;
        syncPlaybar();
    }
    document.addEventListener('langchange', syncSettingsText);
    new MutationObserver(syncSettingsText).observe(root, { attributes: true, attributeFilter: ['data-theme', 'lang'] });

    // ------------------------------------------------------------------
    // Hint sheet. The game calls SudokuNative.hint(info, actions) after it has
    // used up the hint; returning true means "the app shows it". The player
    // can then show the cell or place the number. info = { cell, digit,
    // kind, text, left, total }, kind = wrong | naked | hidden-row |
    // hidden-col | hidden-box | advanced | reveal
    // ------------------------------------------------------------------
    var hintSheet = el(
        '<dialog class="sheet native-hint" aria-labelledby="hint-title">' +
            '<span class="hint__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.9 1 .9 1.7V16h5.4v-.5c0-.7.4-1.3.9-1.7A6 6 0 0 0 12 3z"/></svg></span>' +
            '<p class="tag hint__count"></p>' +
            '<h2 class="hint__title" id="hint-title" tabindex="-1" autofocus></h2>' +
            '<p class="hint__where"></p>' +
            '<p class="hint__text"></p>' +
            '<div class="hint__actions">' +
                '<button type="button" class="btn btn--ghost hint__show"></button>' +
                '<button type="button" class="btn hint__place"></button>' +
            '</div>' +
            '<button type="button" class="hint__close" data-i18n-label="close">×</button>' +
        '</dialog>',
    );
    document.body.appendChild(hintSheet);
    var hintTarget = null;
    var hintActions = null;

    function cleanupHint() {
        if (hintTarget) hintTarget.classList.remove('hint-target');
        hintTarget = null;
        hintActions = null;
    }
    function closeHint() {
        if (!hintSheet.open) return;
        hintSheet.classList.add('closing');
        setTimeout(function () {
            hintSheet.classList.remove('closing');
            hintSheet.close();
            cleanupHint();
        }, 220);
    }
    hintSheet.addEventListener('close', cleanupHint);
    hintSheet.addEventListener('cancel', function (e) {
        e.preventDefault(); // Esc / Android back: animate out instead
        closeHint();
    });
    hintSheet.addEventListener('click', function (e) {
        if (e.target === hintSheet) closeHint(); // tap on the backdrop
    });
    $('.hint__close', hintSheet).addEventListener('click', closeHint);
    $('.hint__show', hintSheet).addEventListener('click', function () {
        if (hintActions) hintActions.show();
        closeHint();
    });
    $('.hint__place', hintSheet).addEventListener('click', function () {
        var a = hintActions;
        closeHint();
        if (a) setTimeout(a.place, 120); // let the sheet start sliding away first
    });

    window.SudokuNative.hint = function (info, actions) {
        var title = info.kind.indexOf('hidden') === 0 ? 'hintT_hidden' : 'hintT_' + info.kind;
        $('.hint__count', hintSheet).textContent = fmt('hintOf', { a: info.total - info.left, b: info.total });
        $('.hint__title', hintSheet).textContent = s(title);
        $('.hint__where', hintSheet).textContent = fmt('hintWhere', {
            r: Math.floor(info.cell / 9) + 1,
            c: (info.cell % 9) + 1,
        });
        $('.hint__text', hintSheet).textContent = info.text;
        $('.hint__show', hintSheet).textContent = s('hintShow');
        $('.hint__show', hintSheet).hidden = info.kind === 'reveal';
        $('.hint__place', hintSheet).textContent = fmt('hintPlace', { n: info.digit });
        hintSheet.dataset.kind = info.kind;

        hintActions = actions;
        hintTarget = $('#board .cell[data-i="' + info.cell + '"]');
        if (hintTarget) hintTarget.classList.add('hint-target');
        hintSheet.showModal();
        return true;
    };

    // ------------------------------------------------------------------
    // Stats as cards: a win-rate ring plus best time / average / best score /
    // streak. Built from the saved stats each time the game re-renders its
    // list (which stays in the page, hidden, for the reset button & a11y).
    // ------------------------------------------------------------------
    var LEVELS = ['easy', 'medium', 'hard', 'expert', 'master', 'extreme'];
    function lang() { return root.getAttribute('lang') || 'en'; }
    function num(n) { return new Intl.NumberFormat(lang()).format(n); }
    function time(sec) {
        sec = Math.max(0, Math.floor(sec));
        var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = String(sec % 60).padStart(2, '0');
        return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : String(m).padStart(2, '0') + ':' + x;
    }
    function esc(t) { var d = document.createElement('span'); d.textContent = t; return d.innerHTML; }

    var statsCards = el('<div class="native-stats"></div>');
    var statsList = $('#stats-list');
    statsList.before(statsCards);
    function renderStatsCards() {
        var tabsEl = $('#stats-tabs');
        var tabs = tabsEl ? Array.prototype.slice.call(tabsEl.children) : [];
        var idx = tabs.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; });
        var level = LEVELS[idx < 0 ? 0 : idx];
        var levelLabel = tabs[idx < 0 ? 0 : idx] ? tabs[idx < 0 ? 0 : idx].textContent : level;
        var all = {};
        try { all = JSON.parse(window.SudokuStorage.getItem('sudoku:stats') || '{}'); } catch (e) {}
        var st = Object.assign({ started: 0, won: 0, perfect: 0, bestTime: 0, totalTime: 0, streak: 0, bestStreak: 0, bestScore: 0 }, all[level] || {});
        var rate = st.started ? Math.round((st.won / st.started) * 100) : 0;
        var avg = st.won ? Math.round(st.totalTime / st.won) : 0;

        // recent games of this level (sudoku:history, newest last)
        var hist = [];
        try { hist = JSON.parse(window.SudokuStorage.getItem('sudoku:history') || '[]'); } catch (e) {}
        if (!Array.isArray(hist)) hist = [];
        var mine = hist.filter(function (h) { return h && h.lv === level; });
        var bestDate = st.bestDate
            ? new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'short' }).format(new Date(st.bestDate + 'T12:00:00'))
            : '';
        // this month's average win time vs the all-time average
        var month = new Date().toISOString().slice(0, 7);
        var monthWins = mine.filter(function (h) { return h.r === 'won' && String(h.d).slice(0, 7) === month; });
        var monthSub = '';
        if (avg && monthWins.length) {
            var mAvg = Math.round(monthWins.reduce(function (a, h) { return a + h.t; }, 0) / monthWins.length);
            var diff = mAvg - avg;
            monthSub = fmt('thisMonth', { t: (diff < 0 ? '−' : '+') + time(Math.abs(diff)).replace(/^0(\d:)/, '$1') });
        }
        var last = mine.slice(-10);
        var maxT = last.reduce(function (a, h) { return Math.max(a, h.t || 0); }, 1);
        var bars = last.map(function (h, k) {
            var won = h.r === 'won';
            var pct = won ? Math.max(14, Math.round((h.t / maxT) * 100)) : 10;
            return '<i class="' + (won ? 'won' : 'lost') + (k === last.length - 1 ? ' last' : '') + '" style="--h:' + pct + '%" title="' +
                esc(time(h.t) + ' · ' + h.d) + '"></i>';
        }).join('');
        statsCards.innerHTML =
            '<div class="ns-card ns-rate" style="--p:' + rate + '">' +
                '<div class="ns-ring"><span>' + rate + '%</span></div>' +
                '<div><p class="ns-label">' + esc(g('win-rate')) + '</p>' +
                '<p class="ns-big">' + esc(fmt('nOfM', { n: num(st.won), m: num(st.started) })) + '</p>' +
                '<p class="ns-sub">' + esc(g('games-won')) + ' · ' + esc(levelLabel) + '</p></div>' +
            '</div>' +
            '<div class="ns-card"><p class="ns-label">' + esc(g('best-time')) + '</p><p class="ns-val">' + (st.bestTime ? time(st.bestTime) : '—') + '</p>' +
                (bestDate ? '<p class="ns-sub">' + esc(bestDate) + '</p>' : '') + '</div>' +
            '<div class="ns-card"><p class="ns-label">' + esc(g('avg-time')) + '</p><p class="ns-val">' + (avg ? time(avg) : '—') + '</p>' +
                (monthSub ? '<p class="ns-sub">' + esc(monthSub) + '</p>' : '') + '</div>' +
            '<div class="ns-card ns-score"><p class="ns-label">' + esc(g('best-score')) + '</p><p class="ns-val">' + num(st.bestScore) + '</p>' +
                '<p class="ns-sub">' + esc(fmt('perfectN', { n: num(st.perfect) })) + '</p></div>' +
            '<div class="ns-card ns-streak"><p class="ns-label">' + esc(g('cur-streak')) + '</p><p class="ns-val">' + num(st.streak) +
                (st.streak ? ' <span class="ns-flame" aria-hidden="true">🔥</span>' : '') + '</p>' +
                '<p class="ns-sub">' + esc(g('best')) + ' ' + num(st.bestStreak) + '</p></div>' +
            '<p class="label ns-chart-label">' + esc(s('last10')) + '</p>' +
            '<div class="ns-card ns-chart">' +
                (last.length ? '<div class="ns-bars">' + bars + '</div>' : '<p class="ns-sub">' + esc(g('not-played')) + '</p>') +
            '</div>';
    }
    new MutationObserver(renderStatsCards).observe(statsList, { childList: true });

    // ------------------------------------------------------------------
    // Daily: "Today's puzzle" hero card on top (CSS reorders the page);
    // its small title line follows the selected day
    // ------------------------------------------------------------------
    var dayCard = $('#day-card');
    var dayTitle = el('<p class="day-card__hero" data-native="todayPuzzle"></p>');
    $('#day-level').before(dayTitle);
    function syncDayCard() {
        // only "Today's puzzle" when today is selected; otherwise the date line is enough
        var sel = document.querySelector('#cal-grid .day.sel');
        dayCard.classList.toggle('is-today', !!(sel && sel.classList.contains('today')));
    }
    new MutationObserver(syncDayCard).observe($('#cal-grid'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

    // ------------------------------------------------------------------
    // Win: full-screen result with the solved board on top and the title
    // split into two lines (the second in the accent colour)
    // ------------------------------------------------------------------
    var win = $('#dlg-win');
    var mini = el('<div class="win-board" aria-hidden="true"></div>');
    win.prepend(mini);
    var winTitle = $('.result__title', win);
    function onWinOpen() {
        if (!win.open) return;
        var cells = document.querySelectorAll('#board .cell');
        var html = '';
        cells.forEach(function (c) {
            html += '<i class="' + (c.classList.contains('given') ? 'g' : '') + '">' + esc(c.textContent.trim().charAt(0)) + '</i>';
        });
        mini.innerHTML = html;
        // no mistakes → "Clean solve." instead of the game's "Well done!"
        var lastGame = null;
        try { var hh = JSON.parse(window.SudokuStorage.getItem('sudoku:history') || '[]'); lastGame = hh[hh.length - 1]; } catch (e) {}
        var clean = !!(lastGame && lastGame.r === 'won' && lastGame.m === 0);
        winTitle.textContent = clean ? s('cleanSolve') : g('win-title');
        // "Well done!" → "Well" / "done!"
        var words = winTitle.textContent.trim().split(/\s+/);
        if (words.length > 1) {
            var last = words.pop();
            winTitle.innerHTML = '<span>' + esc(words.join(' ')) + '</span><span class="accent">' + esc(last) + '</span>';
        }
        // the level for the tag line ("Solved · Hard")
        win.querySelector('.tag').setAttribute('data-level', $('#hud-level').textContent);
    }
    new MutationObserver(onWinOpen).observe(win, { attributes: true, attributeFilter: ['open'] });

    // ------------------------------------------------------------------
    // Ko-fi: now and then, after leaving a win, a sheet asks for support.
    // Only after 3+ wins, at most once every 3 days, 1 chance in 4, and
    // never again once "Don't show this again" is ticked.
    // ------------------------------------------------------------------
    var KOFI_URL = 'https://ko-fi.com/egenesio';
    var KOFI_NEVER = 'native:kofi-never';
    var KOFI_LAST = 'native:kofi-last';
    var kofiSheet = el(
        '<dialog class="sheet native-hint native-kofi" aria-labelledby="kofi-title">' +
            '<span class="hint__icon" aria-hidden="true">' + ICON.kofi + '</span>' +
            '<p class="tag">Ko-fi</p>' +
            '<h2 class="hint__title" id="kofi-title" tabindex="-1" autofocus data-native="kofiAskTitle"></h2>' +
            '<p class="hint__text" data-native="kofiAskText"></p>' +
            '<label class="kofi__never"><input type="checkbox" /><span data-native="kofiNever"></span></label>' +
            '<div class="hint__actions">' +
                '<button type="button" class="btn btn--ghost kofi__later" data-native="notNow"></button>' +
                '<button type="button" class="btn kofi__go" data-native="kofi"></button>' +
            '</div>' +
            '<button type="button" class="hint__close" data-i18n-label="close">×</button>' +
        '</dialog>',
    );
    document.body.appendChild(kofiSheet);
    var kofiNever = $('.kofi__never input', kofiSheet);
    function kofiStore() { return window.SudokuStorage || window.localStorage; }
    function closeKofi() {
        if (!kofiSheet.open) return;
        if (kofiNever.checked) kofiStore().setItem(KOFI_NEVER, '1');
        kofiSheet.classList.add('closing');
        setTimeout(function () {
            kofiSheet.classList.remove('closing');
            kofiSheet.close();
        }, 220);
    }
    function showKofi() {
        kofiSheet.querySelectorAll('[data-native]').forEach(function (n) { n.textContent = s(n.getAttribute('data-native')); });
        kofiNever.checked = false;
        kofiStore().setItem(KOFI_LAST, String(Date.now()));
        kofiSheet.showModal();
    }
    function maybeKofi() {
        var st = kofiStore();
        if (st.getItem(KOFI_NEVER) === '1') return;
        if (Date.now() - (+st.getItem(KOFI_LAST) || 0) < 3 * 864e5) return;
        var wins = 0;
        try { JSON.parse(st.getItem('sudoku:history') || '[]').forEach(function (h) { if (h.r === 'won') wins++; }); } catch (e) {}
        if (wins < 3 || Math.random() >= 0.25) return;
        setTimeout(function () {
            if (!document.querySelector('dialog[open]')) showKofi();
        }, 700);
    }
    window.__showKofi = showKofi; // for testing from devtools
    kofiSheet.addEventListener('cancel', function (e) { e.preventDefault(); closeKofi(); });
    kofiSheet.addEventListener('click', function (e) { if (e.target === kofiSheet) closeKofi(); });
    $('.hint__close', kofiSheet).addEventListener('click', closeKofi);
    $('.kofi__later', kofiSheet).addEventListener('click', closeKofi);
    $('.kofi__go', kofiSheet).addEventListener('click', function () {
        closeKofi();
        var Browser = Cap.Plugins.Browser;
        if (Browser) Browser.open({ url: KOFI_URL }).catch(function () { location.href = KOFI_URL; });
        else location.href = KOFI_URL;
    });
    var winWasOpen = false;
    new MutationObserver(function () {
        if (winWasOpen && !win.open) maybeKofi();
        winWasOpen = win.open;
    }).observe(win, { attributes: true, attributeFilter: ['open'] });
    // (on a language change the game rewrites the title as plain text; it is
    // split again the next time the dialog opens)

    // ------------------------------------------------------------------
    // Export / import
    // The website downloads a .json file, which a WebView can't do. In the
    // app, Export writes the same file to the cache and opens the share
    // sheet (Save to Files, Drive, mail…). Import keeps the game's own file
    // picker, which works in both WebViews. The file format is identical.
    // ------------------------------------------------------------------
    var dataDesc = $('#dlg-settings [data-i18n="data-desc"]');
    if (dataDesc) {
        dataDesc.removeAttribute('data-i18n'); // "…in this browser" → "…on this device"
        dataDesc.setAttribute('data-native', 'dataDesc');
    }

    function localDate() {
        var d = new Date();
        var p = function (n) { return String(n).padStart(2, '0'); };
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }
    // same shape as exportAll() in web/js/store.js
    function exportData() {
        var store = window.SudokuStorage;
        var data = {};
        store.keys().forEach(function (k) {
            if (k.indexOf('sudoku:') === 0) data[k] = store.getItem(k);
        });
        return { app: 'sudoku', version: 1, data: data };
    }
    var exportBtn = $('#data-export');
    exportBtn.addEventListener('click', async function (e) {
        var Fs = Cap.Plugins.Filesystem;
        var Share = Cap.Plugins.Share;
        if (!Fs || !Share || !window.SudokuStorage) return; // fall back to the game's own handler
        e.stopImmediatePropagation();
        window.dispatchEvent(new Event('pagehide')); // the game saves the current game on pagehide
        var name = 'sudoku-progress-' + localDate() + '.json';
        try {
            var res = await Fs.writeFile({
                path: name,
                data: JSON.stringify(exportData(), null, 2),
                directory: 'CACHE',
                encoding: 'utf8',
            });
            await Share.share({ title: name, files: [res.uri], dialogTitle: name });
        } catch (err) {
            // closing the share sheet without choosing counts as an error on iOS
            if (!/cancel/i.test(String(err && (err.message || err)))) {
                console.error('[ui] export failed', err);
                alert(s('exportFail'));
            }
        }
    }, true);

    // ------------------------------------------------------------------
    syncTabs();
    syncSettingsText();
})();
