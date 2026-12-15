(function () {
    'use strict';

    function whenReady(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    }

    function fetchJson(url) {
        return fetch(url, { cache: 'no-cache' }).then(function (response) {
            if (!response.ok) {
                throw new Error('Réponse HTTP ' + response.status);
            }
            return response.json();
        });
    }

    function fetchText(url) {
        return fetch(url, { cache: 'no-cache' }).then(function (response) {
            if (!response.ok) {
                throw new Error('Réponse HTTP ' + response.status);
            }
            return response.text();
        });
    }

    function fetchBuffer(url) {
        return fetch(url, { cache: 'no-cache' }).then(function (response) {
            if (!response.ok) {
                throw new Error('Réponse HTTP ' + response.status);
            }
            return response.arrayBuffer();
        });
    }

    function decompressIfNeeded(buffer) {
        var bytes = new Uint8Array(buffer);
        if (bytes.length < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) {
            return Promise.resolve(buffer);
        }
        if (typeof window.DecompressionStream !== 'function') {
            return Promise.reject(new Error('Décompression gzip indisponible'));
        }
        var stream = new Blob([buffer]).stream().pipeThrough(
            new window.DecompressionStream('gzip')
        );
        return new Response(stream).arrayBuffer();
    }

    function clamp(value, minimum, maximum) {
        return Math.max(minimum, Math.min(maximum, value));
    }

    function runLabelUtc(value) {
        var date = new Date(value);
        function two(number) {
            return String(number).padStart(2, '0');
        }
        return two(date.getUTCDate()) + '/' + two(date.getUTCMonth() + 1) +
            ' ' + two(date.getUTCHours()) + 'z';
    }

    function initMap(app) {
        var isInitializing = true;
        var urlInitParams = new URLSearchParams(window.location.search);
        var urlInitModel = urlInitParams.get('model');
        var urlInitLayer = urlInitParams.get('parametre') || urlInitParams.get('layer');
        var urlInitRegion = urlInitParams.get('region');
        var initialModelMap = {
            meteo_climat_pro_france: { path: 'output/meteo_climat_pro_france', name: 'Modèle Météo-Climat Pro France & Régions', badge: 'HD Multi' },
            meteo_climat_pro: { path: 'output/meteo_climat_pro', name: 'Modèle Météo-Climat Pro Europe', badge: 'Consensus' },
            consensus: { path: 'output/meteo_climat_pro', name: 'Modèle Météo-Climat Pro Europe', badge: 'Consensus' },
            consensus_france: { path: 'output/meteo_climat_pro_france', name: 'Modèle Météo-Climat Pro France & Régions', badge: 'HD Multi' },
            probabilites: { path: 'output/probabilites', name: 'PROBABILITÉS Europe', badge: '24h' },
            probabilites_france: { path: 'output/probabilites_france', name: 'PROBABILITÉS France', badge: '24h' },
            gfs: { path: 'output/gfs', name: 'GFS Europe', badge: '0,25°' },
            gfs_france: { path: 'output/gfs_france', name: 'GFS France', badge: '0,25°' },
            gfs_antilles: { path: 'output/gfs_antilles', name: 'GFS Arc Antillais', badge: '0,25°' },
            gfs_etats_unis: { path: 'output/gfs_etats_unis', name: 'GFS États-Unis', badge: '0,25°' },
            arpege: { path: 'output/arpege', name: 'ARPEGE Europe', badge: '0,25°' },
            arpege_france: { path: 'output/arpege_france', name: 'ARPEGE France', badge: '0,1°' },
            icon_eu: { path: 'output/icon_eu', name: 'ICON-EU Europe', badge: '7 km' },
            icon_eu_france: { path: 'output/icon_eu_france', name: 'ICON-EU France', badge: '7 km' },
            ifs: { path: 'output/ifs', name: 'ECMWF IFS Europe', badge: '0,25°' },
            ifs_france: { path: 'output/ifs_france', name: 'ECMWF IFS France', badge: '0,25°' },
            ifs_antilles: { path: 'output/ifs_antilles', name: 'ECMWF IFS Arc Antillais', badge: '0,25°' },
            ifs_etats_unis: { path: 'output/ifs_etats_unis', name: 'ECMWF IFS États-Unis', badge: '0,25°' },
            ifs_ocean_indien: { path: 'output/ifs_ocean_indien', name: 'ECMWF IFS Océan Indien Sud-Ouest', badge: '0,25°' },
            ifs_pacifique_ouest: { path: 'output/ifs_pacifique_ouest', name: 'ECMWF IFS Pacifique Ouest / Typhons', badge: '0,25°' },
            ifs_pacifique_sud: { path: 'output/ifs_pacifique_sud', name: 'ECMWF IFS Pacifique Sud & Océanie', badge: '0,25°' },
            ifs_pacifique_est: { path: 'output/ifs_pacifique_est', name: 'ECMWF IFS Pacifique Est & Hawaï', badge: '0,25°' },
            ifs_ocean_indien_nord: { path: 'output/ifs_ocean_indien_nord', name: 'ECMWF IFS Bengale & Mer d\'Arabie', badge: '0,25°' },
            aifs: { path: 'output/aifs', name: 'ECMWF AIFS Europe', badge: '0,25°' },
            aifs_france: { path: 'output/aifs_france', name: 'ECMWF AIFS France', badge: '0,25°' },
            aifs_antilles: { path: 'output/aifs_antilles', name: 'ECMWF AIFS Arc Antillais', badge: '0,25°' },
            aifs_etats_unis: { path: 'output/aifs_etats_unis', name: 'ECMWF AIFS États-Unis', badge: '0,25°' },
            gfs_ocean_indien: { path: 'output/gfs_ocean_indien', name: 'GFS Océan Indien Sud-Ouest', badge: '0,25°' },
            aifs_ocean_indien: { path: 'output/aifs_ocean_indien', name: 'AIFS Océan Indien Sud-Ouest', badge: '0,25°' },
            gfs_pacifique_ouest: { path: 'output/gfs_pacifique_ouest', name: 'GFS Pacifique Ouest / Typhons', badge: '0,25°' },
            aifs_pacifique_ouest: { path: 'output/aifs_pacifique_ouest', name: 'AIFS Pacifique Ouest / Typhons', badge: '0,25°' },
            gfs_pacifique_sud: { path: 'output/gfs_pacifique_sud', name: 'GFS Pacifique Sud & Océanie', badge: '0,25°' },
            aifs_pacifique_sud: { path: 'output/aifs_pacifique_sud', name: 'AIFS Pacifique Sud & Océanie', badge: '0,25°' },
            gfs_pacifique_est: { path: 'output/gfs_pacifique_est', name: 'GFS Pacifique Est & Hawaï', badge: '0,25°' },
            aifs_pacifique_est: { path: 'output/aifs_pacifique_est', name: 'AIFS Pacifique Est & Hawaï', badge: '0,25°' },
            gfs_ocean_indien_nord: { path: 'output/gfs_ocean_indien_nord', name: 'GFS Bengale & Mer d\'Arabie', badge: '0,25°' },
            aifs_ocean_indien_nord: { path: 'output/aifs_ocean_indien_nord', name: 'AIFS Bengale & Mer d\'Arabie', badge: '0,25°' }
        };
        if (urlInitModel && initialModelMap[urlInitModel]) {
            app.dataset.model = urlInitModel;
            app.dataset.baseUrl = initialModelMap[urlInitModel].path;
            var initTitleSpan = document.querySelector('.amfm-title-text');
            if (initTitleSpan) initTitleSpan.textContent = initialModelMap[urlInitModel].name;
            var initBadge = document.querySelector('.amfm-badge');
            if (initBadge) initBadge.textContent = initialModelMap[urlInitModel].badge;
            var initModelSel = document.getElementById('select-model');
            if (initModelSel) initModelSel.value = urlInitModel;
        }
        if (urlInitLayer) {
            app.dataset.variable = urlInitLayer;
        }

        var baseUrl = (app.dataset.baseUrl || '').replace(/\/+$/, '');
        var requestedLayer = app.dataset.variable || 'temperature';
        var timezone = app.dataset.timezone || 'Europe/Paris';
        var moduleVersion = app.dataset.moduleVersion || '1.0.0';
        var animationEnabled = app.dataset.animation !== '0';
        var reducedMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        var menuToggle = app.querySelector('[data-amfm-menu-toggle]');
        var menuClose = app.querySelector('[data-amfm-menu-close]');
        var layerMenu = app.querySelector('[data-amfm-layer-menu]');
        var layerGrid = app.querySelector('[data-amfm-layer-grid]');
        var currentLayerText = app.querySelector('[data-amfm-current-layer]');
        var previousButton = app.querySelector('[data-amfm-previous]');
        var playButton = app.querySelector('[data-amfm-play]');
        var nextButton = app.querySelector('[data-amfm-next]');
        var validity = app.querySelector('[data-amfm-validity]');
        var lead = app.querySelector('[data-amfm-lead]');
        var run = app.querySelector('[data-amfm-run]');
        var generated = app.querySelector('[data-amfm-generated]');
        var stale = app.querySelector('[data-amfm-stale]');
        var viewport = app.querySelector('[data-amfm-viewport]');
        var weatherCanvas = app.querySelector('[data-amfm-weather]');
        var frontsCanvas = app.querySelector('[data-amfm-fronts]');
        var vectorCanvas = app.querySelector('[data-amfm-vectors]');
        var valuesCanvas = app.querySelector('[data-amfm-values]');
        var labelsCanvas = app.querySelector('[data-amfm-labels]');
        var frontsContext = frontsCanvas ? frontsCanvas.getContext('2d') : null;
        var vectorContext = vectorCanvas ? vectorCanvas.getContext('2d') : null;
        var valuesContext = valuesCanvas ? valuesCanvas.getContext('2d') : null;
        var labelsContext = labelsCanvas ? labelsCanvas.getContext('2d') : null;
        var mapTitle = app.querySelector('[data-amfm-map-title]');
        var mapRun = app.querySelector('[data-amfm-map-run]');
        var mapDate = app.querySelector('[data-amfm-map-date]');
        var loading = app.querySelector('[data-amfm-loading]');
        var errorBox = app.querySelector('[data-amfm-error]');
        var unavailableBox = app.querySelector('[data-amfm-unavailable]');
        var unavailableText = app.querySelector('[data-amfm-unavailable-text]');
        var slider = app.querySelector('[data-amfm-slider]');
        var legend = app.querySelector('[data-amfm-legend]');
        var zoomIn = app.querySelector('[data-amfm-zoom-in]');
        var zoomOut = app.querySelector('[data-amfm-zoom-out]');
        var reset = app.querySelector('[data-amfm-reset]');
        var fullscreen = app.querySelector('[data-amfm-fullscreen]');
        var zoomLevel = app.querySelector('[data-amfm-zoom-level]');
        var probe = app.querySelector('[data-amfm-probe]');
        var probeValue = app.querySelector('[data-amfm-probe-value]');
        var probeLabel = app.querySelector('[data-amfm-probe-label]');
        var toolButtons = app.querySelectorAll('[data-amfm-tool]');
        var toolHint = app.querySelector('[data-amfm-tool-hint]');
        var advancedTools = app.querySelector('[data-amfm-advanced-tools]');
        var captureButton = app.querySelector('[data-amfm-capture]');
        var captureScreenButton = app.querySelector('[data-amfm-capture-screen]') || app.querySelector('[data-amfm-capture-landscape]');
        var captureJpegButton = app.querySelector('[data-amfm-capture-jpeg]');
        var captureGifButton = app.querySelector('[data-amfm-capture-gif]');
        var captureGifScreenButton = app.querySelector('[data-amfm-capture-gif-screen]');
        var captureTiktokButton = app.querySelector('[data-amfm-capture-tiktok]');
        var toggleCitiesButton = app.querySelector('[data-amfm-toggle-cities]');
        var toggleValuesButton = app.querySelector('[data-amfm-toggle-values]');
        var toggleCyclonesButton = app.querySelector('[data-amfm-toggle-cyclones]');
        var toggleFrontsButton = app.querySelector('[data-amfm-toggle-fronts]');
        var btnToggleCycloneCone = document.getElementById('btn-toggle-cyclone-cone');
        var btnToggleCycloneTracks = document.getElementById('btn-toggle-cyclone-tracks');
        var btnToggleCycloneLabels = document.getElementById('btn-toggle-cyclone-labels');
        var btnToggleCycloneNameOnly = document.getElementById('btn-toggle-cyclone-name-only');
        var btnToggleCycloneDetails = document.getElementById('btn-toggle-cyclone-details');
        var toggleSeaButton = app.querySelector('[data-amfm-toggle-sea]');
        var seaSelect = app.querySelector('[data-amfm-select-sea]');
        var pinButton = app.querySelector('[data-amfm-pin]');
        var toggleTvButton = app.querySelector('[data-amfm-toggle-tv]');
        var tvExitButton = app.querySelector('[data-amfm-tv-exit]');
        var toggleDiagramButton = app.querySelector('[data-amfm-toggle-diagram]');

        var meteogramModal = app.querySelector('[data-amfm-meteogram-modal]');
        var meteogramClose = app.querySelector('[data-amfm-meteogram-close]');
        var meteogramCity = app.querySelector('[data-amfm-meteogram-city]');
        var meteogramCoords = app.querySelector('[data-amfm-meteogram-coords]');
        var meteogramCanvas = app.querySelector('[data-amfm-meteogram-canvas]');
        var meteogramTabs = app.querySelectorAll('[data-amfm-meteogram-tab]');
        var meteogramTabActive = 'temperature';
        var meteogramPoint = null;
        var diagramActive = false;


        var mapBadge = app.querySelector('[data-amfm-map-badge]');
        var badgeParam = app.querySelector('[data-amfm-badge-param]');
        var badgeModel = app.querySelector('[data-amfm-badge-model]');
        var badgeDate = app.querySelector('[data-amfm-badge-date]');

        var diagramPopup = app.querySelector('[data-amfm-diagram-popup]');
        var diagramTitle = app.querySelector('[data-amfm-diagram-title]');
        var diagramBody = app.querySelector('[data-amfm-diagram-body]');
        var diagramStatus = app.querySelector('[data-amfm-diagram-status]');
        var diagramClose = app.querySelector('[data-amfm-diagram-close]');

        var manifest = null;
        var currentLayer = requestedLayer;
        var currentModel = app.dataset.model || 'arome';
        var currentStep = 0;
        var loadToken = 0;
        var timer = null;
        var transform = { scale: 1, x: 0, y: 0 };
        var activePointers = new Map();
        var gesture = null;
        var places = [];
        var placeBuckets = new Map();
        var citiesVisible = true;
        var valuesVisible = false;
        var cyclonesVisible = true;
        var frontsVisible = false;
        var cycloneConeVisible = true;
        var cycloneTracksVisible = true;
        // cycloneLabelMode: 'name_only' (par défaut : épuré, idéal téléchargement), 'full' (cartouche complet), 'none' (masqué)
        var cycloneLabelMode = (function () {
            var p = (urlInitParams.get('cyclone_label') || '').toLowerCase();
            if (p === 'full' || p === 'details' || p === 'all') return 'full';
            if (p === 'none' || p === 'off' || p === 'false' || p === '0') return 'none';
            return 'name_only';
        })();
        var cycloneLabelsVisible = (cycloneLabelMode !== 'none');
        var activeCyclonesData = [];
        var hiddenStorms = new Set();
        function getStormKey(storm) {
            if (!storm) return '';
            return String(storm.id || storm.name || (storm.lat + '_' + storm.lon)).trim().toLowerCase();
        }
        function isStormVisible(storm) {
            return !hiddenStorms.has(getStormKey(storm));
        }
        // seaMode: 'land' par défaut (mer bleue masquée), 'none' (terres & mer partout), 'coast' (terres + littoral)
        var seaMode = (function () {
            var s = (urlInitParams.get('sea') || urlInitParams.get('sea_mode') || '').toLowerCase();
            if (s === 'all' || s === 'none' || s === 'mer' || s === 'both') return 'none';
            if (s === 'coast' || s === 'littoral' || s === 'bord_de_mer') return 'coast';
            return 'land';
        })();
        var vectorDefinition = null;
        var currentWeatherImage = null;
        var logoImage = new Image();
        logoImage.crossOrigin = 'anonymous';
        logoImage.src = (app && app.dataset && app.dataset.logo) ? app.dataset.logo : 'logo.png';
        window.amfmSetLogo = function (src) {
            if (logoImage) logoImage.src = src;
            if (app) app.dataset.logo = src;
        };
        window._composeCaptureCanvas = function() { return composeCaptureCanvas.apply(null, arguments); };
        window._computeTvFrontsData = function() { return computeTvFrontsData.apply(null, arguments); };
        window._loadTiktokAssets = function() { return loadTiktokAssets.apply(null, arguments); };
        window._getCurrentWeatherImage = function() { return currentWeatherImage; };
        window._getCurrentLayer = function() { return currentLayer; };
        window._getTiktokAssets = function() { return tiktokAssets; };
        window._renderTiktokCardToCanvas = function() { return renderTiktokCardToCanvas.apply(null, arguments); };
        window._getCurrentProbe = function() { return currentProbe; };
        window._getPeriodCompositeCanvas = function() { return periodCompositeCanvas; };
        window._computePeriodComposite = function() { return computePeriodComposite.apply(null, arguments); };
        window._hiddenStorms = hiddenStorms;
        window._focusOnCyclone = function(s) { return focusOnCyclone(s); };
        window._findHitStorm = function(x, y) { return findHitStorm(x, y); };
        window._projectCoords = function(lat, lon) { return projectCoords(lat, lon); };
        window._computeMapRect = function(w, h, t) { return computeMapRect(w, h, t); };
        var franceMaskImage = new Image();
        franceMaskImage.crossOrigin = 'anonymous';
        franceMaskImage.src = resolvePath('maps/mask_france.png');
        var maskSamplerCanvas = document.createElement('canvas');
        maskSamplerCanvas.width = 2200;
        maskSamplerCanvas.height = 1640;
        var maskSamplerContext = maskSamplerCanvas.getContext ? maskSamplerCanvas.getContext('2d', { willReadFrequently: true }) : null;
        var maskSamplerReady = false;

        var alphaMaskCanvas = null;
        var alphaMaskVersion = null;
        function isTemperatureLayer(key) {
            if (!key) return false;
            return key === 'temperature' ||
                   key === 'temperature_ressentie' ||
                   key === 'point_rosee' ||
                   key === 'humidex' ||
                   key === 'temperature_min_24h' ||
                   key === 'temperature_max_24h' ||
                   key === 'temperature_850' ||
                   key.indexOf('temp') !== -1;
        }

        var SEA_MASK_EXCLUDED = {
            vagues: true,
            periode_vagues: true,
            houle: true,
            nebulosite: true,
            nuages_bas: true,
            nuages_moyens: true,
            nuages_eleves: true,
            nuages: true,
            humidite: true,
            pression: true,
            pression_surface: true,
            geopotentiel_500: true,
            geopotentiel_500_meteociel: true
        };

        function shouldLayerMaskSea(key) {
            if (!key) return false;
            var lk = key.toLowerCase();
            if (SEA_MASK_EXCLUDED[lk]) return false;
            return true;
        }

        function getAlphaMaskCanvas() {
            if (!maskSamplerReady || !maskSamplerCanvas || !maskSamplerContext) return null;
            if (alphaMaskCanvas && alphaMaskVersion === currentModel &&
                alphaMaskCanvas.width === maskSamplerCanvas.width &&
                alphaMaskCanvas.height === maskSamplerCanvas.height) {
                return alphaMaskCanvas;
            }
            try {
                var c = document.createElement('canvas');
                c.width = maskSamplerCanvas.width;
                c.height = maskSamplerCanvas.height;
                var ctx = c.getContext('2d');
                var imgData = maskSamplerContext.getImageData(0, 0, c.width, c.height);
                var d = imgData.data;
                for (var i = 0; i < d.length; i += 4) {
                    d[i + 3] = d[i]; // luminance -> alpha (255 terre, 0 mer)
                }
                ctx.putImageData(imgData, 0, 0);
                alphaMaskCanvas = c;
                alphaMaskVersion = currentModel;
                return alphaMaskCanvas;
            } catch (e) {
                return null;
            }
        }

        franceMaskImage.onload = function () {
            visibleBBoxCache = null;
            alphaMaskCanvas = null;
            if (maskSamplerContext) {
                try {
                    maskSamplerContext.drawImage(franceMaskImage, 0, 0, 2200, 1640);
                    maskSamplerReady = true;
                } catch (e) {}
            }
            scheduleRender();
        };

        function isLand(u, v) {
            if (seaMode === 'none' || !shouldLayerMaskSea(currentLayer)) return true;
            if (!maskSamplerReady || !maskSamplerContext) return true;
            var px = Math.min(Math.max(0, Math.round(u * 2199)), 2199);
            var py = Math.min(Math.max(0, Math.round(v * 1639)), 1639);
            var pix = maskSamplerContext.getImageData(px, py, 1, 1).data;
            if (pix[0] > 64 || (pix[3] > 64 && pix[0] > 64)) return true;

            if (seaMode === 'coast') {
                // Inclusion généreuse du trait de côte et des zones littorales (~16 km)
                var r = 18;
                var offsets = [
                    [r, 0], [-r, 0], [0, r], [0, -r],
                    [13, 13], [-13, 13], [13, -13], [-13, -13],
                    [r, Math.round(r / 2)], [-r, Math.round(r / 2)], [Math.round(r / 2), r], [Math.round(r / 2), -r]
                ];
                for (var i = 0; i < offsets.length; i++) {
                    var nx = Math.min(Math.max(0, px + offsets[i][0]), 2199);
                    var ny = Math.min(Math.max(0, py + offsets[i][1]), 1639);
                    var npix = maskSamplerContext.getImageData(nx, ny, 1, 1).data;
                    if (npix[0] > 64 || (npix[3] > 64 && npix[0] > 64)) {
                        return true;
                    }
                }
            }
            return false;
        }
        // Fond de carte (pays voisins inclus, style Positron)
        var fondImageElement = new Image();
        fondImageElement.crossOrigin = 'anonymous';
        fondImageElement.src = resolvePath('maps/fond.webp');
        var currentProbe = null;
        var probeLoadToken = 0;
        var samplerCanvas = document.createElement('canvas');
        var samplerContext = samplerCanvas.getContext ? samplerCanvas.getContext(
            '2d', { willReadFrequently: true }
        ) : null;
        var samplerReady = false;
        var hoverFrame = null;
        var lastHover = null;
        var renderFrame = null;
        var webgl = null;
        var fallbackContext = null;
        var maxScale = 64;
        var pendingFocus = null;
        var toolMode = null;
        var pinnedEnabled = false;
        var pinnedPoint = null;
        var tapStart = null;
        var departmentCache = new Map();
        var diagramLoadToken = 0;

        var validityFormat;
        var runFormat;
        var mapDateFormat;
        try {
            validityFormat = new Intl.DateTimeFormat('fr-FR', {
                timeZone: timezone,
                weekday: 'short',
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23'
            });
            runFormat = new Intl.DateTimeFormat('fr-FR', {
                timeZone: timezone,
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23'
            });
            mapDateFormat = new Intl.DateTimeFormat('fr-FR', {
                timeZone: timezone,
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23'
            });
        } catch (formatError) {
            validityFormat = new Intl.DateTimeFormat('fr-FR');
            runFormat = validityFormat;
            mapDateFormat = validityFormat;
        }

        function resolvePath(path) {
            if (/^(?:https?:\/\/|data:|blob:)/i.test(path || '')) {
                return path;
            }
            if (path && (String(path).indexOf('config/') === 0 || String(path).indexOf('js/') === 0)) {
                return String(path).replace(/^\/+/, '');
            }
            return baseUrl + '/' + String(path || '').replace(/^\/+/, '');
        }

        function versioned(path) {
            if (/^(?:data:|blob:)/i.test(path || '')) {
                return String(path);
            }
            var separator = String(path).indexOf('?') === -1 ? '?' : '&';
            var version = manifest && manifest.generated_at ? manifest.generated_at : Date.now();
            return resolvePath(path) + separator + 'v=' + encodeURIComponent(version);
        }

        function showError(message) {
            stopAnimation();
            if (loading) loading.hidden = true;
            if (errorBox) {
                errorBox.textContent = message;
                errorBox.hidden = false;
            }
        }

        function clearError() {
            if (errorBox) {
                errorBox.hidden = true;
                errorBox.textContent = '';
            }
        }

        function parseProbe(buffer) {
            if (!buffer || buffer.byteLength < 16) {
                throw new Error('grille de valeurs tronquée');
            }
            var view = new DataView(buffer);
            var signature = String.fromCharCode(
                view.getUint8(0),
                view.getUint8(1),
                view.getUint8(2),
                view.getUint8(3)
            );
            var width = view.getUint16(4, true);
            var height = view.getUint16(6, true);
            if (signature !== 'HKV1' || !width || !height ||
                    buffer.byteLength < 16 + width * height * 2) {
                throw new Error('grille de valeurs invalide');
            }
            return {
                view: view,
                width: width,
                height: height,
                minimum: view.getFloat32(8, true),
                maximum: view.getFloat32(12, true)
            };
        }

        function probeCell(grid, x, y) {
            if (!grid) return null;
            if (grid.data) {
                var v = grid.data[y * grid.width + x];
                return (v === undefined || isNaN(v)) ? null : v;
            }
            if (!grid.view) return null;
            var code = grid.view.getUint16(
                16 + (y * grid.width + x) * 2,
                true
            );
            if (code === 65535) {
                return null;
            }
            return grid.minimum + code / 65534 *
                (grid.maximum - grid.minimum);
        }

        function sampleProbe(grid, u, v) {
            if (!grid) {
                return null;
            }
            var x = clamp(u, 0, 1) * (grid.width - 1);
            var y = clamp(v, 0, 1) * (grid.height - 1);
            var x0 = Math.floor(x);
            var y0 = Math.floor(y);
            var x1 = Math.min(x0 + 1, grid.width - 1);
            var y1 = Math.min(y0 + 1, grid.height - 1);
            var fx = x - x0;
            var fy = y - y0;
            var samples = [
                [x0, y0, (1 - fx) * (1 - fy)],
                [x1, y0, fx * (1 - fy)],
                [x0, y1, (1 - fx) * fy],
                [x1, y1, fx * fy]
            ];
            var total = 0;
            var weight = 0;
            samples.forEach(function (entry) {
                var value = probeCell(grid, entry[0], entry[1]);
                if (value === null || entry[2] <= 0) {
                    return;
                }
                total += value * entry[2];
                weight += entry[2];
            });
            return weight > 0 ? total / weight : null;
        }

        function parseColour(value) {
            var clean = String(value || '').replace('#', '');
            if (!/^[0-9a-f]{6}$/i.test(clean)) {
                return [0, 0, 0];
            }
            return [
                parseInt(clean.slice(0, 2), 16),
                parseInt(clean.slice(2, 4), 16),
                parseInt(clean.slice(4, 6), 16)
            ];
        }

        function valueFromColour(red, green, blue, layer) {
            if (!layer || !Array.isArray(layer.stops) || layer.stops.length < 2) {
                return null;
            }
            var stops = layer.stops.map(function (stop) {
                return {
                    value: Number(stop.value),
                    colour: parseColour(stop.color)
                };
            });
            var target = [red, green, blue];
            var bestValue = null;
            var bestDistance = Infinity;
            for (var index = 0; index < stops.length - 1; index += 1) {
                var first = stops[index];
                var second = stops[index + 1];
                var fraction = 0;
                if (!layer.discrete) {
                    var dr = second.colour[0] - first.colour[0];
                    var dg = second.colour[1] - first.colour[1];
                    var db = second.colour[2] - first.colour[2];
                    var denominator = dr * dr + dg * dg + db * db;
                    if (denominator > 0) {
                        fraction = clamp(
                            ((target[0] - first.colour[0]) * dr +
                                (target[1] - first.colour[1]) * dg +
                                (target[2] - first.colour[2]) * db) /
                                denominator,
                            0,
                            1
                        );
                    }
                }
                var candidate = [
                    first.colour[0] + (second.colour[0] - first.colour[0]) * fraction,
                    first.colour[1] + (second.colour[1] - first.colour[1]) * fraction,
                    first.colour[2] + (second.colour[2] - first.colour[2]) * fraction
                ];
                var distance = Math.pow(target[0] - candidate[0], 2) +
                    Math.pow(target[1] - candidate[1], 2) +
                    Math.pow(target[2] - candidate[2], 2);
                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestValue = first.value +
                        (second.value - first.value) * fraction;
                } else if (Math.abs(distance - bestDistance) < 15.0) {
                    var candVal = first.value + (second.value - first.value) * fraction;
                    // Disambiguate magenta wrap-around: if candidate is positive hot and bestValue is negative cold, prefer hot when red >= 90
                    if (candVal > 30 && bestValue < 0 && target[0] >= 90) {
                        bestDistance = distance;
                        bestValue = candVal;
                    }
                }
            }
            return bestValue;
        }

        function prepareImageSampler(source) {
            samplerReady = false;
            if (!samplerContext || !source) {
                return;
            }
            var width = Number(source.naturalWidth || source.width ||
                (manifest && manifest.width) || 0);
            var height = Number(source.naturalHeight || source.height ||
                (manifest && manifest.height) || 0);
            if (!width || !height) {
                return;
            }
            try {
                samplerCanvas.width = width;
                samplerCanvas.height = height;
                samplerContext.clearRect(0, 0, width, height);
                samplerContext.drawImage(source, 0, 0, width, height);
                samplerReady = true;
            } catch (samplingError) {
                samplerReady = false;
            }
        }

        function samplePalette(u, v, layer) {
            if (!samplerReady || !samplerContext) {
                return null;
            }
            var x = clamp(Math.round(u * (samplerCanvas.width - 1)),
                0, samplerCanvas.width - 1);
            var y = clamp(Math.round(v * (samplerCanvas.height - 1)),
                0, samplerCanvas.height - 1);
            try {
                var pixel = samplerContext.getImageData(x, y, 1, 1).data;
                if (pixel[3] < 12) {
                    return layer.transparent_below !== null &&
                        layer.transparent_below !== undefined ? 0 : null;
                }
                return valueFromColour(pixel[0], pixel[1], pixel[2], layer);
            } catch (samplingError) {
                samplerReady = false;
                return null;
            }
        }

        function loadProbe(step) {
            var token = ++probeLoadToken;
            currentProbe = null;
            var path = step && step.probes && step.probes[currentLayer];
            if (!path) {
                return Promise.resolve();
            }
            return fetchBuffer(versioned(path))
                .then(decompressIfNeeded)
                .then(parseProbe)
                .then(function (grid) {
                    if (token !== probeLoadToken) {
                        return;
                    }
                    currentProbe = grid;
                    if (lastHover) {
                        updateProbe(lastHover.x, lastHover.y);
                    }
                    if (valuesVisible) {
                        scheduleRender();
                    }
                })
                .catch(function () {
                    if (token === probeLoadToken) {
                        currentProbe = null;
                    }
                });
        }

        function hideProbe() {
            lastHover = null;
            if (hoverFrame !== null && window.cancelAnimationFrame) {
                window.cancelAnimationFrame(hoverFrame);
                hoverFrame = null;
            }
            if (probe) {
                probe.hidden = true;
                probe.classList.remove('active');
            }
        }

        function pointerMapPosition(clientX, clientY) {
            var box = viewport.getBoundingClientRect();
            var screenX = clientX - box.left;
            var screenY = clientY - box.top;
            // Projection UNIQUE (computeMapRect) : identique au raster et aux
            // vecteurs → la sonde lit exactement ce qui est affiché.
            var mapRect = computeMapRect(box.width, box.height);
            var u = (screenX - mapRect.x) / mapRect.w;
            var v = (screenY - mapRect.y) / mapRect.h;
            if (u < 0 || u > 1 || v < 0 || v > 1) {
                return null;
            }
            return {
                screenX: screenX,
                screenY: screenY,
                u: u,
                v: v,
                width: box.width,
                height: box.height
            };
        }

        function updateProbe(clientX, clientY) {
            if (!probe || !probeValue || !probeLabel || !manifest ||
                    !currentWeatherImage) {
                hideProbe();
                return;
            }
            lastHover = { x: clientX, y: clientY };
            var position = pointerMapPosition(clientX, clientY);
            var layer = (manifest.layers && manifest.layers[currentLayer]) || (window.WEATHER_PALETTES && window.WEATHER_PALETTES[currentLayer]);
            if (!position || !layer) {
                probe.hidden = true;
                return;
            }
            if (!isLand(position.u, position.v)) {
                hideProbe();
                return;
            }
            var value = sampleProbe(currentProbe, position.u, position.v);
            var estimated = false;
            if (value === null) {
                value = samplePalette(position.u, position.v, layer);
                estimated = value !== null;
            }
            if (value === null || !Number.isFinite(value)) {
                probe.hidden = true;
                return;
            }
            var decimals = clamp(Number(layer.decimals) || 0, 0, 2);
            var formatted = Number(value).toLocaleString('fr-FR', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals
            });
            probeValue.textContent = (estimated ? '≈ ' : '') + formatted +
                (layer.unit ? ' ' + layer.unit : '');
            probeLabel.textContent = layer.label || currentLayer;
            probe.hidden = false;
            probe.classList.add('active');

            var tooltipWidth = probe.offsetWidth || 170;
            var tooltipHeight = probe.offsetHeight || 54;
            var left = position.screenX + 16;
            var top = position.screenY + 16;
            if (left + tooltipWidth > position.width - 8) {
                left = position.screenX - tooltipWidth - 16;
            }
            if (top + tooltipHeight > position.height - 8) {
                top = position.screenY - tooltipHeight - 16;
            }
            probe.style.left = Math.max(8, left) + 'px';
            probe.style.top = Math.max(8, top) + 'px';
        }

        var pinnedElement = null;

        function clearPinned() {
            if (pinnedElement && pinnedElement.parentNode) {
                pinnedElement.parentNode.removeChild(pinnedElement);
            }
            pinnedElement = null;
            pinnedPoint = null;
        }

        function positionPinned() {
            if (!pinnedElement || !pinnedPoint || !viewport) {
                return;
            }
            var box = viewport.getBoundingClientRect();
            // Projection UNIQUE (computeMapRect) : l'épingle reste collée au
            // point exact du raster, cohérente avec la sonde et l'affichage.
            var mapRect = computeMapRect(box.width, box.height);
            var screenX = mapRect.x + pinnedPoint.u * mapRect.w;
            var screenY = mapRect.y + pinnedPoint.v * mapRect.h;
            if (screenX < -40 || screenX > box.width + 40 || screenY < -40 || screenY > box.height + 40) {
                pinnedElement.style.display = 'none';
                return;
            }
            pinnedElement.style.display = '';
            var width = pinnedElement.offsetWidth || 170;
            var height = pinnedElement.offsetHeight || 54;
            var left = screenX + 14;
            var top = screenY - height - 14;
            if (left + width > box.width - 8) {
                left = screenX - width - 14;
            }
            if (top < 8) {
                top = screenY + 14;
            }
            pinnedElement.style.left = Math.max(8, Math.min(left, box.width - width - 8)) + 'px';
            pinnedElement.style.top = Math.max(8, Math.min(top, box.height - height - 8)) + 'px';
        }

        function pinProbeAt(clientX, clientY) {
            if (!manifest || !currentWeatherImage) {
                return;
            }
            var position = pointerMapPosition(clientX, clientY);
            var layer = (manifest.layers && manifest.layers[currentLayer]) || (window.WEATHER_PALETTES && window.WEATHER_PALETTES[currentLayer]);
            if (!position || !layer) {
                return;
            }
            var value = sampleProbe(currentProbe, position.u, position.v);
            var estimated = false;
            if (value === null) {
                value = samplePalette(position.u, position.v, layer);
                estimated = value !== null;
            }
            if (value === null || !Number.isFinite(value)) {
                return;
            }
            clearPinned();
            var decimals = clamp(Number(layer.decimals) || 0, 0, 2);
            var formatted = Number(value).toLocaleString('fr-FR', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals
            });
            pinnedElement = document.createElement('div');
            pinnedElement.className = 'amfm-probe amfm-probe-pinned';
            var strong = document.createElement('strong');
            strong.textContent = (estimated ? '≈ ' : '') + formatted + (layer.unit ? ' ' + layer.unit : '');
            var label = document.createElement('span');
            label.textContent = layer.label || currentLayer;
            var close = document.createElement('button');
            close.type = 'button';
            close.className = 'amfm-probe-pin-close';
            close.setAttribute('aria-label', 'Retirer l’épingle');
            close.textContent = '×';
            close.addEventListener('click', function (event) {
                event.stopPropagation();
                clearPinned();
            });
            pinnedElement.appendChild(strong);
            pinnedElement.appendChild(label);
            pinnedElement.appendChild(close);
            viewport.appendChild(pinnedElement);
            pinnedPoint = { u: position.u, v: position.v };
            positionPinned();
        }

        function screenToLatLon(clientX, clientY) {
            if (!manifest || !manifest.bounds) {
                return null;
            }
            var position = pointerMapPosition(clientX, clientY);
            if (!position) {
                return null;
            }
            var bounds = manifest.bounds;
            var west = Number(bounds.west);
            var east = Number(bounds.east);
            var northY = mercator(Number(bounds.north));
            var southY = mercator(Number(bounds.south));
            var rawLon = west + position.u * (east - west);
            return {
                latitude: inverseMercator(northY - position.v * (northY - southY)),
                longitude: rawLon > 180 ? rawLon - 360 : rawLon
            };
        }

        function nearestPlace(latitude, longitude) {
            if (!placeBuckets.size) {
                return null;
            }
            var baseLat = Math.floor(latitude);
            var baseLon = Math.floor(longitude);
            var best = null;
            var bestDistance = Infinity;
            for (var dLat = -2; dLat <= 2; dLat += 1) {
                for (var dLon = -2; dLon <= 2; dLon += 1) {
                    var bucket = placeBuckets.get((baseLat + dLat) + '|' + (baseLon + dLon));
                    if (!bucket) {
                        continue;
                    }
                    for (var index = 0; index < bucket.length; index += 1) {
                        var place = bucket[index];
                        var placeLat = Number(place[2]);
                        var placeLon = Number(place[3]);
                        var dy = placeLat - latitude;
                        var dx = (placeLon - longitude) * Math.cos(latitude * Math.PI / 180);
                        var distance = dx * dx + dy * dy;
                        if (distance < bestDistance) {
                            bestDistance = distance;
                            best = place;
                        }
                    }
                }
            }
            return best;
        }

        function setToolHint(message) {
            if (!toolHint) {
                toolHint = document.querySelector('[data-amfm-tool-hint]');
                if (!toolHint && app) {
                    toolHint = document.createElement('div');
                    toolHint.setAttribute('data-amfm-tool-hint', '');
                    toolHint.className = 'amfm-tool-hint-toast';
                    app.appendChild(toolHint);
                }
            }
            if (!toolHint) return;
            toolHint.textContent = message || '';
            toolHint.hidden = !message;
            if (toolHint._timer) {
                clearTimeout(toolHint._timer);
                toolHint._timer = null;
            }
            if (message) {
                toolHint._timer = setTimeout(function() {
                    if (toolHint) toolHint.hidden = true;
                }, 3500);
            }
        }

        function setToolMode(mode) {
            toolMode = toolMode === mode ? null : mode;
            toolButtons.forEach(function (button) {
                var active = button.dataset.amfmTool === toolMode;
                button.classList.toggle('is-active', active);
                button.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            if (advancedTools) {
                advancedTools.hidden = toolMode !== 'zoom';
            }
            if (toolMode !== 'zoom' && pinnedEnabled) {
                pinnedEnabled = false;
                if (pinButton) {
                    pinButton.setAttribute('aria-pressed', 'false');
                }
                clearPinned();
            }
            if (toolMode === 'diagram') {
                setToolHint('Cliquez sur la carte pour afficher le diagramme AROME du point choisi.');
            } else {
                setToolHint('');
                closeDiagram();
            }
        }

        // Scanne le masque France (2200×1640) et retourne le rectangle englobant
        // des pixels effectivement couverts (valeur > 0). Permet un cadrage
        // d'export qui ne montre JAMAIS de zone vide (coins du trapèze AROME,
        // mer, pays voisins non maillés) : le cadre suit la donnée réelle.
        var visibleBBoxCache = null;
        function computeVisibleBBox() {
            if (visibleBBoxCache) {
                return visibleBBoxCache;
            }
            if (!franceMaskImage || !franceMaskImage.complete || !franceMaskImage.naturalWidth) {
                return null;
            }
            var mw = franceMaskImage.naturalWidth;
            var mh = franceMaskImage.naturalHeight;
            if (mw < 2 || mh < 2) {
                return null;
            }
            try {
                var mc = document.createElement('canvas');
                mc.width = mw;
                mc.height = mh;
                var mctx = mc.getContext('2d', { willReadFrequently: true });
                if (!mctx) {
                    return null;
                }
                mctx.drawImage(franceMaskImage, 0, 0);
                var data = mctx.getImageData(0, 0, mw, mh).data;
                var x0 = mw, y0 = mh, x1 = -1, y1 = -1;
                // Balayage par pas de 2 puis affinage : 2200×1640 pixels = 3,6 M
                // de lectures, quelques dizaines de ms suffisent en pas de 2.
                for (var y = 0; y < mh; y += 2) {
                    var row = y * mw * 4;
                    for (var x = 0; x < mw; x += 2) {
                        if (data[row + x * 4 + 3] > 8) {
                            if (x < x0) x0 = x;
                            if (x > x1) x1 = x;
                            if (y < y0) y0 = y;
                            if (y > y1) y1 = y;
                        }
                    }
                }
                if (x1 < 0) {
                    return null;
                }
                // Affinage sur la bande de 1 px autour du bbox grossier.
                var xa = Math.max(0, x0 - 2), xb = Math.min(mw - 1, x1 + 2);
                var ya = Math.max(0, y0 - 2), yb = Math.min(mh - 1, y1 + 2);
                for (var yy = ya; yy <= yb; yy++) {
                    var rr = yy * mw * 4;
                    for (var xx = xa; xx <= xb; xx++) {
                        if (data[rr + xx * 4 + 3] > 8) {
                            if (xx < x0) x0 = xx;
                            if (xx > x1) x1 = xx;
                            if (yy < y0) y0 = yy;
                            if (yy > y1) y1 = yy;
                        }
                    }
                }
                visibleBBoxCache = { x0: x0, y0: y0, x1: x1, y1: y1 };
                return visibleBBoxCache;
            } catch (e) {
                return null;
            }
        }

                function isImageOrCanvasReady(img) {
            if (!img) return false;
            if (typeof img.getContext === 'function' || (typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement)) {
                return (img.width > 0 && img.height > 0);
            }
            return !!(img.complete && (img.naturalWidth || img.width));
        }

        function composeCaptureCanvas(customStep, customImage, isScreen) {
            var activeImg = customImage || currentWeatherImage;
            var vw = viewport.clientWidth;
            var vh = viewport.clientHeight;
            if (!vw || !vh) {
                return null;
            }

            var isWorld = isWorldDomain();
            var natH = isWorld ? 1320.0 : 1640.0;
            var outW, outH, hScale, vScale, offX, offY;

            if (isScreen) {
                // Capture d'écran HD EXACTE : reproduction au pixel près de la vue affichée à l'écran (x2 pour netteté Retina/4K)
                var ratio = 2.0;
                outW = Math.round(vw * ratio);
                outH = Math.round(vh * ratio);
                var mapRect = computeMapRect(vw, vh);
                hScale = (mapRect.w / 2200.0) * ratio;
                vScale = (mapRect.h / natH) * ratio;
                offX = mapRect.x * ratio;
                offY = mapRect.y * ratio;
            } else {
                var isEuropeExport = isEuropeDomain();
                var isFranceExport = !isEuropeExport && !isWorld;

                if (transform.scale > 1.08) {
                    // 🌟 Vue zoomée (qu'on soit en France, en Europe ou sur un domaine mondial : reproduction HD exacte du cadrage actif)
                    outW = 2200;
                    outH = Math.round(natH);
                    var viewRect = computeMapRect(vw, vh);
                    var u0 = (0 - viewRect.x) / viewRect.w;
                    var u1 = (vw - viewRect.x) / viewRect.w;
                    var v0 = (0 - viewRect.y) / viewRect.h;
                    var v1 = (vh - viewRect.y) / viewRect.h;
                    var vueW = Math.max(0.01, u1 - u0);
                    var vueH = Math.max(0.01, v1 - v0);
                    var k = Math.max(outW / (vueW * 2200.0), outH / (vueH * natH));
                    hScale = k;
                    vScale = k;
                    var uc = (u0 + u1) / 2;
                    var vc = (v0 + v1) / 2;
                    offX = outW / 2 - uc * 2200.0 * k;
                    offY = outH / 2 - vc * natH * k;
                } else if (isEuropeExport || isWorld) {
                    // Vue globale standard Europe ou Monde (Antilles, USA, Océan Indien)
                    outW = 2200;
                    outH = Math.round(natH);
                    hScale = 1.0;
                    vScale = 1.0;
                    offX = 0;
                    offY = 0;
                } else if (isFranceExport) {
                    // Vue France entière : boîte Météo-NPDC (West: -5.8°, East: +10.2°, North: 51.6°, South: 41.1°)
                    outW = 2200;
                    outH = 1640;
                    var fx0 = 270;  // Ouest Bretagne
                    var fx1 = 1870; // Est Corse
                    var fy0 = 125;  // Nord Mer du Nord / Sud Angleterre
                    var fy1 = 1460; // Sud Bonifacio
                    var fw = fx1 - fx0; // 1600
                    var fh = fy1 - fy0; // 1335
                    var scale = Math.min(outW / fw, outH / fh);
                    hScale = scale;
                    vScale = scale;
                    var cx = (fx0 + fx1) / 2; // 1070
                    var cy = (fy0 + fy1) / 2; // 792.5
                    offX = outW / 2 - cx * scale;
                    offY = outH / 2 - cy * scale;
                }
            }

            // Zone réellement couverte par la carte dans le canvas d'export
            var mapRect = {
                left: Math.max(0, offX),
                right: Math.min(outW, offX + 2200 * hScale),
                top: Math.max(0, offY),
                bottom: Math.min(outH, offY + (isWorld ? 1320.0 : 1640.0) * vScale)
            };
            if (mapRect.right <= mapRect.left || mapRect.bottom <= mapRect.top) {
                mapRect = { left: 0, right: outW, top: 0, bottom: outH };
            }

            var output = document.createElement('canvas');
            output.width = outW;
            output.height = outH;
            var context = output.getContext('2d');

            // Fond sombre du domaine (#0b1220)
            context.fillStyle = '#0b1220';
            context.fillRect(0, 0, output.width, output.height);

            // Fond de carte terres/mers (clip plein écran)
            context.save();
            context.beginPath();
            context.rect(0, 0, outW, outH);
            context.clip();
            var shouldMaskSea = (seaMode === 'land' && shouldLayerMaskSea(currentLayer));
            if (shouldMaskSea) {
                context.save();
                context.transform(hScale, 0, 0, vScale, offX, offY);
                context.fillStyle = '#1c4280';
                context.fillRect(0, 0, 2200, isWorld ? 1320.0 : 1640.0);
                if (fondImageElement && fondImageElement.complete && fondImageElement.naturalWidth) {
                    var aMask = getAlphaMaskCanvas();
                    if (aMask) {
                        var fCan = document.createElement('canvas');
                        fCan.width = 2200;
                        fCan.height = isWorld ? 1320 : 1640;
                        var fCtx = fCan.getContext('2d');
                        fCtx.drawImage(fondImageElement, 0, 0);
                        fCtx.save();
                        fCtx.globalCompositeOperation = 'destination-in';
                        fCtx.drawImage(aMask, 0, 0);
                        fCtx.restore();
                        context.drawImage(fCan, 0, 0);
                    } else {
                        context.drawImage(fondImageElement, 0, 0);
                    }
                }
                context.restore();
            } else {
                if (fondImageElement && fondImageElement.complete && fondImageElement.naturalWidth) {
                    context.save();
                    context.transform(hScale, 0, 0, vScale, offX, offY);
                    context.drawImage(fondImageElement, 0, 0);
                    context.restore();
                } else {
                    context.fillStyle = '#8fa3b8';
                    context.fillRect(0, 0, output.width, output.height);
                }
            }

            // Dalle météo (si disponible)
            if (isImageOrCanvasReady(activeImg)) {
                var weatherMasked = document.createElement('canvas');
                weatherMasked.width = output.width;
                weatherMasked.height = output.height;
                var weatherCtx = weatherMasked.getContext('2d');
                weatherCtx.save();
                weatherCtx.transform(hScale, 0, 0, vScale, offX, offY);
                weatherCtx.drawImage(activeImg, 0, 0);
                if (seaMode === 'land' && shouldLayerMaskSea(currentLayer)) {
                    var aMask = getAlphaMaskCanvas();
                    if (aMask) {
                        weatherCtx.globalCompositeOperation = 'destination-in';
                        weatherCtx.drawImage(aMask, 0, 0);
                    }
                }
                weatherCtx.restore();
                context.drawImage(weatherMasked, 0, 0);
            } else {
                // Paramètre non disponible : badge central discret sur le fond vierge
                context.save();
                context.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                var msg = 'PARAMÈTRE NON DISPONIBLE POUR CE MODÈLE';
                var tw = context.measureText(msg).width + 64;
                var th = 60;
                var cx = output.width / 2;
                var cy = output.height / 2;
                context.fillStyle = 'rgba(11, 18, 32, 0.92)';
                context.beginPath();
                if (typeof context.roundRect === 'function') {
                    context.roundRect(cx - tw / 2, cy - th / 2, tw, th, 12);
                } else {
                    context.rect(cx - tw / 2, cy - th / 2, tw, th);
                }
                context.fill();
                context.strokeStyle = 'rgba(0, 210, 255, 0.6)';
                context.lineWidth = 2;
                context.stroke();
                context.fillStyle = '#00d2ff';
                context.fillText(msg, cx, cy);
                context.restore();
            }

            // Frontières vectorielles uniques (noir franc 100% net pour France/AROME, adapté Europe)
            if (vectorDefinition && vectorDefinition.paths && vectorDefinition.paths.length) {
                context.save();
                context.transform(hScale, 0, 0, vScale, offX, offY);
                var isFrance = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
                if (isFrance) {
                    // Copie conforme du moteur AROME : noir franc #05080c, hdStrokeFactor 2.4, départements 100% visibles
                    var hdStrokeFactor = 2.4;
                    vectorDefinition.paths.forEach(function (entry) {
                        context.strokeStyle = '#05080c';
                        context.globalAlpha = 1.0;
                        context.lineCap = 'round';
                        context.lineJoin = 'round';
                        context.lineWidth = ((entry.width || 1.6) * hdStrokeFactor) / hScale;
                        context.stroke(entry.path);
                    });
                } else {
                    // Domaine Europe : synoptique
                    var hdStrokeFactor = 1.8;
                    vectorDefinition.paths.forEach(function (entry) {
                        var isDept = entry.kind === 'department';
                        if (isDept && transform.scale <= 1.35) {
                            return;
                        }
                        context.strokeStyle = entry.colour || (isDept ? '#7a828e' : '#0b1220');
                        context.globalAlpha = isDept ? 0.85 : (entry.opacity || 1.0);
                        context.lineCap = 'round';
                        context.lineJoin = 'round';
                        context.lineWidth = ((entry.width || (isDept ? 0.8 : 1.8)) * hdStrokeFactor) / hScale;
                        context.stroke(entry.path);
                    });
                }
                context.restore();
                context.globalAlpha = 1;
            }

            if (frontsVisible && isImageOrCanvasReady(activeImg)) {
                var isFranceDomain = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
                var fMask = (isFranceDomain && typeof tiktokAssets !== 'undefined' && tiktokAssets && tiktokAssets.maskMainland) ? tiktokAssets.maskMainland : null;
                var exportFrontsData = computeTvFrontsData(activeImg, currentLayer, fMask);
                if (exportFrontsData && exportFrontsData.lines && exportFrontsData.lines.length) {
                    context.save();
                    context.transform(hScale, 0, 0, vScale, offX, offY);

                    // Tracé vectoriel broadcast pour l'image exportée / téléchargée
                    // Sur France entière ou domaine global : 9.0px / hScale (équivalent strict des 7.5px natifs avec scale 1.23, net et puissant style TV)
                    // Sur zoom régional : 7.5px / hScale (rendu similaire pour les régions : affirmé, puissant et net sans boudinage)
                    var isZoomedExport = (transform && transform.scale > 1.08);
                    var exportLineWidth = isZoomedExport ? 7.5 : 9.0;
                    context.lineCap = 'round';
                    context.lineJoin = 'round';
                    context.shadowColor = 'rgba(0, 0, 0, 0.85)';
                    context.shadowBlur = (isZoomedExport ? 12.0 : 15.0) / hScale;
                    context.shadowOffsetX = (isZoomedExport ? 3.5 : 4.0) / hScale;
                    context.shadowOffsetY = (isZoomedExport ? 3.5 : 4.0) / hScale;
                    context.strokeStyle = '#ffffff';
                    context.lineWidth = exportLineWidth / hScale;

                    for (var li = 0; li < exportFrontsData.lines.length; li++) {
                        var line = exportFrontsData.lines[li];
                        if (line.length < 2) continue;
                        context.beginPath();
                        context.moveTo(line[0][0] * 2200.0, line[0][1] * natH);
                        for (var pi = 1; pi < line.length; pi++) {
                            context.lineTo(line[pi][0] * 2200.0, line[pi][1] * natH);
                        }
                        context.stroke();
                    }

                    context.restore();
                }
            }

            context.restore(); // Fin clip carte

            // Logo Météo-Climat Pro officiel (en haut à droite, pur PNG sans cadre noir)
            var margin = 32;
            var bannerY = 36;
            var bannerH = 135;

            context.save();
            if (logoImage && logoImage.complete && logoImage.naturalWidth) {
                var logoTargetW = 380;
                var logoTargetH = Math.round(logoTargetW * logoImage.naturalHeight / logoImage.naturalWidth);
                // Logo toujours à l'intérieur de la zone carte (jamais sur le fond noir)
                var lx = Math.min(output.width - margin - logoTargetW, mapRect.right - margin - logoTargetW);
                var ly = Math.max(mapRect.top + 8, bannerY + (bannerH - logoTargetH) / 2);
                context.shadowColor = 'rgba(0, 0, 0, 0.75)';
                context.shadowBlur = 12;
                context.shadowOffsetX = 2;
                context.shadowOffsetY = 2;
                context.drawImage(logoImage, lx, ly, logoTargetW, logoTargetH);
            } else {
                context.textAlign = 'right';
                context.textBaseline = 'top';
                context.font = '800 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                context.fillStyle = '#ffffff';
                context.shadowColor = 'rgba(0, 0, 0, 0.85)';
                context.shadowBlur = 8;
                context.fillText('MÉTÉO-CLIMAT', output.width - margin, bannerY + 20);
                context.font = '900 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                context.fillStyle = '#00d2ff';
                context.fillText('PRO', output.width - margin, bannerY + 68);
            }
            context.restore();

            // Cartouche d'antenne (en haut à gauche)
            var layer = manifest && manifest.layers && manifest.layers[currentLayer];
            var step = customStep || availableSteps()[currentStep];
            var prettyLabel = layer ? layer.label : '';
            var prettyUnit = layer && layer.unit ? layer.unit : '';
            if (typeof window.getLayerPalette === 'function') {
                try {
                    var prettyPal = window.getLayerPalette(currentLayer);
                    if (prettyPal) {
                        prettyLabel = prettyPal.label || prettyLabel;
                        prettyUnit = prettyPal.unit !== undefined ? prettyPal.unit : prettyUnit;
                    }
                } catch (e) {}
            }

            var dateStr = '';
            if (step) {
                try {
                    dateStr = validityFormat.format(new Date(step.valid_time)).replace(':', 'h');
                } catch (e) {
                    dateStr = new Date(step.valid_time).toLocaleDateString('fr-FR');
                }
            }

            var margin = 24;
            var bannerY = 24;
            var bannerH = 175;
            var modelTitle = (manifest && manifest.model_name) ? manifest.model_name : 'AROME HD';
            var paramTitle = prettyLabel + (prettyUnit ? ' (' + prettyUnit + ')' : '');
            var runLabel = '';
            if (manifest && manifest.run_time) {
                try {
                    runLabel = 'Run ' + String(manifest.run_time).slice(11, 16) + 'Z';
                } catch (e) {}
            }
            var dateText = dateStr + (step ? ' (H+' + String(step.lead_hour).padStart(2, '0') + ')' : '');
            var modelAndRun = modelTitle + (runLabel ? ' • ' + runLabel : '');

            if (isPeriodMode || currentLayer.indexOf('_periode') !== -1) {
                if (currentPeriodInfo) {
                    paramTitle = 'SYNTHÈSE : ' + currentPeriodInfo.label + (currentPeriodInfo.unit ? ' (' + currentPeriodInfo.unit + ')' : '');
                    dateText = 'Période du ' + currentPeriodInfo.dateStartStr + ' au ' + currentPeriodInfo.dateEndStr + ' (' + currentPeriodInfo.numDays + 'j)';
                } else {
                    paramTitle = 'SYNTHÈSE : ' + (prettyLabel || 'Période') + (prettyUnit ? ' (' + prettyUnit + ')' : '');
                    dateText = 'Synthèse multi-jours';
                }
            }

            context.font = '700 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            var w1 = context.measureText(paramTitle).width;
            context.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            var w2 = context.measureText(modelAndRun).width;
            context.font = '800 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            var w3 = context.measureText(dateText).width;
            var bannerW = Math.max(w1, w2, w3) + 48;

            // Cartouche toujours à l'intérieur de la zone carte (jamais sur le fond noir)
            var cartLeft = Math.max(margin, mapRect.left + margin);
            var cartTop = Math.max(bannerY, mapRect.top + bannerY);
            bannerW = Math.min(bannerW, Math.max(120, mapRect.right - cartLeft - margin));
            bannerH = Math.min(bannerH, Math.max(60, mapRect.bottom - cartTop - margin));

            context.fillStyle = 'rgba(7, 11, 20, 0.92)';
            context.beginPath();
            if (typeof context.roundRect === 'function') {
                context.roundRect(cartLeft, cartTop, bannerW, bannerH, 16);
            } else {
                context.rect(cartLeft, cartTop, bannerW, bannerH);
            }
            context.fill();
            context.strokeStyle = 'rgba(0, 210, 255, 0.8)';
            context.lineWidth = 3;
            context.stroke();

            // 1. Titre du paramètre météo (en premier, blanc franc)
            context.fillStyle = '#ffffff';
            context.font = '700 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            context.textAlign = 'left';
            context.textBaseline = 'alphabetic';
            context.fillText(paramTitle, cartLeft + 24, cartTop + 48);

            // 2. Modèle météo & Run (en dessous, cyan éclatant)
            context.fillStyle = '#00d2ff';
            context.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            context.fillText(modelAndRun, cartLeft + 24, cartTop + 88);

            // 3. Date & Échéance (en dessous, GRAND, blanc éclatant avec accent cyan)
            context.fillStyle = '#ffffff';
            context.font = '800 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            context.fillText(dateText, cartLeft + 24, cartTop + 140);

            // Légende colorimétrique officielle en bas
            // (Z500 : légende intégrée dans l'image elle-même → pas de surimpression)
            var legendY = 0, legendX = 0, legendW = 0, legendH = 0;
            var z500HasEmbeddedLegend = (currentLayer === 'geopotentiel_500' || currentLayer === 'geopotentiel_500_meteociel');
            if ((layer || isPeriodMode || currentLayer.indexOf('_periode') !== -1) && !z500HasEmbeddedLegend && typeof window.getLayerPalette === 'function' && typeof window.paletteTicks === 'function') {
                try {
                    // Légende toujours à l'intérieur de la zone carte (jamais sur le fond noir)
                    legendW = Math.min(1100, Math.max(200, mapRect.right - mapRect.left - 48));
                    legendH = 96;
                    var legendBottom = 24;
                    legendX = mapRect.left + (mapRect.right - mapRect.left - legendW) / 2;
                    legendY = Math.max(mapRect.top, mapRect.bottom - legendH - legendBottom);

                    context.fillStyle = 'rgba(7, 11, 20, 0.95)';
                    context.beginPath();
                    if (typeof context.roundRect === 'function') {
                        context.roundRect(legendX - 22, legendY - 10, legendW + 44, legendH + 30, 18);
                    } else {
                        context.rect(legendX - 22, legendY - 10, legendW + 44, legendH + 30);
                    }
                    context.fill();
                    context.strokeStyle = 'rgba(0, 210, 255, 0.7)';
                    context.lineWidth = 2.5;
                    context.stroke();

                    // Étiquette
                    context.fillStyle = '#ffffff';
                    context.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                    context.textAlign = 'center';
                    context.textBaseline = 'alphabetic';
                    var legendLabelText = (isPeriodMode && currentPeriodInfo) ? (currentPeriodInfo.label + (currentPeriodInfo.unit ? ' (' + currentPeriodInfo.unit + ')' : '')) : (prettyLabel + (prettyUnit ? ' (' + prettyUnit + ')' : ''));
                    context.fillText(legendLabelText, legendX + legendW / 2, legendY + 30);

                    // Barre
                    var pal = window.getLayerPalette(currentLayer);
                    var stops = pal && pal.stops ? pal.stops : [];
                    var low = (pal && pal.transparent_below !== null && pal.transparent_below !== undefined) ? pal.transparent_below : (stops.length ? stops[0].value : 0);
                    var max = stops.length ? stops[stops.length - 1].value : 1;
                    var span = (max - low) || 1;
                    var barY = legendY + 44;
                    var isDiscreteZ500 = (currentLayer === 'geopotentiel_500' || currentLayer === 'geopotentiel_500_meteociel');
                    if (isDiscreteZ500 && stops.length > 1) {
                        // Z500 : BANDES DISCRÈTES de 4 dam (style Météociel),
                        // chaque classe reçoit la couleur pleine de son seuil bas.
                        var segW = legendW / (stops.length - 1);
                        for (var si = 0; si < stops.length - 1; si++) {
                            context.fillStyle = stops[si].color;
                            context.fillRect(legendX + si * segW, barY, segW + 0.5, 24);
                        }
                    } else {
                        var gradient = context.createLinearGradient(legendX, 0, legendX + legendW, 0);
                        if (pal && pal.transparent_below !== null && pal.transparent_below !== undefined) {
                            gradient.addColorStop(0, 'rgba(0,0,0,0)');
                        }
                        stops.forEach(function (s) {
                            var pos = Math.max(0, Math.min(1, (Number(s.value) - low) / span));
                            gradient.addColorStop(pos, s.color);
                        });
                        context.fillStyle = gradient;
                        context.beginPath();
                        if (typeof context.roundRect === 'function') {
                            context.roundRect(legendX, barY, legendW, 24, 12);
                        } else {
                            context.rect(legendX, barY, legendW, 24);
                        }
                        context.fill();
                    }
                    context.strokeStyle = 'rgba(255,255,255,0.6)';
                    context.lineWidth = 2;
                    context.stroke();

                    // Ticks
                    context.fillStyle = '#eaf1ff';
                    context.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                    var ticks = window.paletteTicks(currentLayer);
                    ticks.forEach(function (tick, i) {
                        var x = legendX + (ticks.length > 1 ? i / (ticks.length - 1) : 0.5) * legendW;
                        context.fillText(String(tick), x, barY + 46);
                    });
                } catch (e) {}
            }
            var occupied = [];
            // Zones protégées ajustées au millimètre (cartouche haut-gauche, logo haut-droite, légende bas)
            occupied.push({ left: 0, right: margin + bannerW + 16, top: 0, bottom: bannerY + bannerH + 16 });
            occupied.push({ left: output.width - margin - 390, right: output.width, top: 0, bottom: bannerY + bannerH + 16 });
            if (legendW > 0 && legendY > 0) {
                occupied.push({ left: legendX - 25, right: legendX + legendW + 25, top: legendY - 15, bottom: output.height });
            } else if (z500HasEmbeddedLegend && manifest && manifest.height) {
                // Légende Z500 intégrée dans l'image (bas ~104 px) → zone protégée équivalente
                var zLegTop = output.height - Math.round(104 * output.height / manifest.height);
                occupied.push({ left: 0, right: output.width, top: zLegTop, bottom: output.height });
            }

            // 🌀 CYCLONES & TYPHONS OVERLAYS dans l'export HD (Cône, trajectoires, badge et creux de pression)
            if (cyclonesVisible && activeCyclonesData && activeCyclonesData.length && manifest && manifest.bounds) {
                var exportMapRect = {
                    x: offX,
                    y: offY,
                    w: 2200.0 * hScale,
                    h: (isWorldDomain() ? 1320.0 : 1640.0) * vScale
                };
                drawCycloneOverlays(context, exportMapRect, output.width, output.height, true, occupied);
            }

            // 📺 Cartouches TV broadcast automatiques (si l'option "Lignes TV" est active / cochée)
            if (frontsVisible && isImageOrCanvasReady(activeImg)) {
                try {
                    var isFranceDom = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
                    var fMask = (isFranceDom && typeof tiktokAssets !== 'undefined' && tiktokAssets && tiktokAssets.maskMainland) ? tiktokAssets.maskMainland : null;
                    var fData = computeTvFrontsData(activeImg, currentLayer, fMask);
                    if (fData && fData.badges && fData.badges.length) {
                        var allExportBadges = fData.badges.slice();

                        // Ajout propre du cartouche Corse sur le domaine France
                        if (isFranceDom && window.getLayerPalette && typeof valueFromColour === 'function') {
                            try {
                                var sCan = document.createElement('canvas');
                                sCan.width = activeImg.naturalWidth || activeImg.width || 2200;
                                sCan.height = activeImg.naturalHeight || activeImg.height || natH;
                                var sCtx = sCan.getContext('2d');
                                sCtx.drawImage(activeImg, 0, 0);
                                var cPix = sCtx.getImageData(1760, 1334, 1, 1).data;
                                if (cPix[3] > 20) {
                                    var cVal = valueFromColour(cPix[0], cPix[1], cPix[2], window.getLayerPalette(currentLayer));
                                    if (cVal !== null && Number.isFinite(cVal)) {
                                        var isRainCorse = (currentLayer.indexOf('pluie') !== -1 || currentLayer.indexOf('precipitations') !== -1);
                                        if (isRainCorse && cVal < 0.8) {
                                            // Pas de cartouche 0 mm sur la Corse sans pluie
                                        } else {
                                            var cLabel = '';
                                            if (currentLayer.indexOf('temperature') !== -1) {
                                                var c0 = Math.floor(cVal / 2) * 2;
                                                var c1 = c0 + 2;
                                                cLabel = c0 + ' à ' + c1 + ' °C';
                                            } else if (isRainCorse) {
                                                var cr0 = Math.max(0, Math.floor(cVal / 5) * 5);
                                                cLabel = (cVal < 1 ? '< 1 mm' : (cr0 === 0 ? '< 5 mm' : (cr0 + ' à ' + (cr0 + 5) + ' mm')));
                                            } else if (currentLayer.indexOf('vent') !== -1 || currentLayer.indexOf('rafales') !== -1) {
                                                var cw0 = Math.floor(cVal / 10) * 10;
                                                cLabel = cw0 + ' à ' + (cw0 + 10) + ' km/h';
                                            } else {
                                                var uName = (window.getLayerPalette && window.getLayerPalette(currentLayer) && window.getLayerPalette(currentLayer).unit) || '';
                                                cLabel = Math.round(cVal) + (uName ? (' ' + uName) : '°');
                                            }
                                            allExportBadges.push({
                                                u: 1700 / 2200.0,
                                                v: 1310 / natH,
                                                label: cLabel,
                                                isCorse: true
                                            });
                                        }
                                    }
                                }
                            } catch (eCorseExp) {}
                        }

                        var bFontSize = hScale < 1.35 ? 36 : 40;
                        context.save();
                        context.font = 'bold ' + bFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                        context.textAlign = 'center';
                        context.textBaseline = 'middle';
                        context.shadowColor = 'rgba(0, 0, 0, 0.8)';
                        context.shadowBlur = 10;
                        context.shadowOffsetX = 3.5;
                        context.shadowOffsetY = 3.5;

                        for (var bi = 0; bi < allExportBadges.length; bi++) {
                            var b = allExportBadges[bi];
                            var bx = b.u * 2200.0 * hScale + offX;
                            var by = b.v * natH * vScale + offY;

                            if (b.isSynoptic) {
                                // ponytail: dimensions ajustées équilibrées (~28% plus compactes que géantes, nettes et lisibles)
                                var scaleFactor = Math.min(hScale, 1.25);
                                var radius = Math.round(58 * scaleFactor);
                                var discColor = (b.actionType === 'D') ? '#0284c7' : '#dc2626';

                                var ptwEst = 120;
                                var estPbw = ptwEst + 36;
                                var estPbh = Math.round(52 * scaleFactor);
                                var estPby = by + radius + Math.round(32 * scaleFactor);

                                var bRect = {
                                    left: bx - Math.max(radius, estPbw / 2) - 12,
                                    right: bx + Math.max(radius, estPbw / 2) + 12,
                                    top: by - radius - 12,
                                    bottom: estPby + estPbh / 2 + 12
                                };
                                var clash = false;
                                for (var oi = 0; oi < occupied.length; oi++) {
                                    var occ = occupied[oi];
                                    if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                        clash = true;
                                        break;
                                    }
                                }
                                if (clash) continue;
                                occupied.push(bRect);

                                context.save();
                                context.shadowColor = 'rgba(0, 0, 0, 0.88)';
                                context.shadowBlur = 16;
                                context.shadowOffsetX = 4;
                                context.shadowOffsetY = 4;

                                context.fillStyle = discColor;
                                context.strokeStyle = '#ffffff';
                                context.lineWidth = 6.0;
                                context.beginPath();
                                context.arc(bx, by, radius, 0, Math.PI * 2);
                                context.fill();
                                context.stroke();

                                context.shadowColor = 'transparent';
                                context.shadowBlur = 0;
                                context.shadowOffsetX = 0;
                                context.shadowOffsetY = 0;
                                context.fillStyle = '#ffffff';
                                context.font = '900 ' + Math.round(68 * scaleFactor) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                                context.textAlign = 'center';
                                context.textBaseline = 'middle';
                                context.fillText(b.actionType, bx, by + 1.5);

                                if (b.pressureText) {
                                    context.font = '900 ' + Math.round(40 * scaleFactor) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                                    var ptw = context.measureText(b.pressureText).width;
                                    var pbw = ptw + 34;
                                    var pbh = Math.round(52 * scaleFactor);
                                    var pby = by + radius + Math.round(32 * scaleFactor);

                                    context.shadowColor = 'rgba(0, 0, 0, 0.82)';
                                    context.shadowBlur = 12;
                                    context.shadowOffsetX = 3.5;
                                    context.shadowOffsetY = 3.5;

                                    context.fillStyle = 'rgba(10, 14, 24, 0.96)';
                                    context.strokeStyle = '#ffffff';
                                    context.lineWidth = 3.5;

                                    context.beginPath();
                                    if (typeof context.roundRect === 'function') context.roundRect(bx - pbw / 2, pby - pbh / 2, pbw, pbh, 14);
                                    else context.rect(bx - pbw / 2, pby - pbh / 2, pbw, pbh);
                                    context.fill();
                                    context.stroke();

                                    context.shadowColor = 'transparent';
                                    context.shadowBlur = 0;
                                    context.fillStyle = '#ffffff';
                                    context.fillText(b.pressureText, bx, pby + 2.5);
                                }
                                context.restore();
                            } else {
                                var text = b.label;
                                var curFontSize = bFontSize; // Même taille pour tous les cartouches
                                context.font = 'bold ' + curFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                                var tw = context.measureText(text).width;
                                var padX = 20;
                                var padY = 12;
                                var bw = Math.max(180, tw + padX * 2);
                                var bh = curFontSize + padY * 2;
                                var rad = 14;

                                // Protection bord d'image : élimine les cartouches tronqués aux bords en zoom régional
                                if (bx - bw / 2 < 14 || bx + bw / 2 > output.width - 14 || by - bh / 2 < 14 || by + bh / 2 > output.height - 14) {
                                    continue;
                                }

                                // Protection anti-collision avec le titre, le logo ou la légende
                                var bRect = { left: bx - bw / 2 - 6, right: bx + bw / 2 + 6, top: by - bh / 2 - 6, bottom: by + bh / 2 + 6 };
                                var clash = false;
                                for (var oi = 0; oi < occupied.length; oi++) {
                                    var occ = occupied[oi];
                                    if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                        clash = true;
                                        break;
                                    }
                                }
                                if (clash) continue;
                                occupied.push(bRect);

                                context.fillStyle = 'rgba(18, 22, 32, 0.95)';
                                context.strokeStyle = '#ffffff';
                                context.lineWidth = 2.5;

                                context.beginPath();
                                if (typeof context.roundRect === 'function') {
                                    context.roundRect(bx - bw / 2, by - bh / 2, bw, bh, rad);
                                } else {
                                    context.rect(bx - bw / 2, by - bh / 2, bw, bh);
                                }
                                context.fill();
                                context.stroke();

                                context.fillStyle = '#ffffff';
                                context.fillText(text, bx, by + 3.0);
                            }
                        }
                        context.restore();
                    }
                } catch (eFrontExp) {}
            }

            // Villes sur la carte (respecte citiesVisible et se masque automatiquement si valuesVisible est actif)
            if (citiesVisible && !valuesVisible && manifest && manifest.bounds && places && places.length) {
                try {
                    var bounds = manifest.bounds;
                    var northY = mercator(Number(bounds.north));
                    var southY = mercator(Number(bounds.south));
                    var longitudeSpan = Number(bounds.east) - Number(bounds.west);
                    var mercatorSpan = northY - southY;
                    if (longitudeSpan && mercatorSpan) {
                        var exportScale = hScale;
                        // Alignement exact sur la densité du site (vue France = métropoles régionales clés ~95k hab, max 32)
                        var popMin = exportScale < 1.35 ? 95000 : (exportScale < 2.25 ? 45000 : (exportScale < 3.5 ? 15000 : 5000));
                        var maxLabels = exportScale < 1.35 ? 32 : (exportScale < 2.25 ? 50 : 80);
                        var fontSize = exportScale < 1.35 ? 22 : 24;
                        context.font = '800 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                        context.textAlign = 'center';
                        context.textBaseline = 'middle';
                        context.lineJoin = 'round';
                        context.strokeStyle = '#000000';
                        context.fillStyle = '#ffffff';
                        context.lineWidth = 4.8;

                        var drawn = 0;
                        for (var pi = 0; pi < places.length; pi += 1) {
                            var place = places[pi];
                            if (!Array.isArray(place) || place.length < 4) { continue; }
                            // Densité AROME : seules les agglomérations au-dessus du seuil (évite la foule de communes)
                            if (Number(place[1]) < popMin) { continue; }
                            var proj = projectCoords(Number(place[2]), Number(place[3]));
                            var u = proj.u;
                            var v = proj.v;
                            var sx = u * 2200 * hScale + offX;
                            var sy = v * (isWorldDomain() ? 1320.0 : 1640.0) * vScale + offY;
                            if (sx < 25 || sx > output.width - 25 || sy < 25 || sy > output.height - 25) {
                                continue;
                            }
                            var text = String(place[0]);
                            var tw = context.measureText(text).width;
                            var rect = { left: sx - tw / 2 - 6, right: sx + tw / 2 + 6, top: sy - 14, bottom: sy + 14 };
                            var clash = false;
                            for (var oi = 0; oi < occupied.length; oi += 1) {
                                var other = occupied[oi];
                                if (rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top) {
                                    clash = true;
                                    break;
                                }
                            }
                            if (clash) { continue; }
                            occupied.push(rect);
                            context.strokeText(text, sx, sy);
                            context.fillText(text, sx, sy);
                            drawn += 1;
                            if (drawn >= maxLabels) { break; }
                        }
                    }
                } catch (e) {}
            }

            // Grille de valeurs numériques (si valuesVisible activé)
            var vLayer = (manifest && manifest.layers && manifest.layers[currentLayer]) || (window.getLayerPalette ? window.getLayerPalette(currentLayer) : null);
            if (valuesVisible && (vLayer || isPeriodMode || currentLayer.indexOf('_periode') !== -1)) {
                try {
                    var stepGrid = hScale < 1.35 ? 88 : (hScale < 2.5 ? 78 : 66);
                    var valFontSize = hScale < 1.35 ? 30 : 32;
                    context.font = '900 ' + valFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                    context.textAlign = 'center';
                    context.textBaseline = 'middle';
                    context.lineJoin = 'round';

                    // Sampler couleur local (fallback si pas de probe HKV)
                    var localSampler = samplerContext;
                    if (isImageOrCanvasReady(customImage)) {
                        var tempS = document.createElement('canvas');
                        tempS.width = customImage.naturalWidth || customImage.width || 2200;
                        tempS.height = customImage.naturalHeight || customImage.height || 1640;
                        var tempCtx = tempS.getContext('2d', { willReadFrequently: true });
                        tempCtx.drawImage(customImage, 0, 0);
                        localSampler = tempCtx;
                    } else if (isImageOrCanvasReady(activeImg)) {
                        var tempS2 = document.createElement('canvas');
                        tempS2.width = activeImg.naturalWidth || activeImg.width || 2200;
                        tempS2.height = activeImg.naturalHeight || activeImg.height || 1640;
                        var tempCtx2 = tempS2.getContext('2d', { willReadFrequently: true });
                        tempCtx2.drawImage(activeImg, 0, 0);
                        localSampler = tempCtx2;
                    }

                    for (var gy = stepGrid / 2; gy < output.height - 20; gy += stepGrid) {
                        var natH_val = isWorldDomain() ? 1320.0 : 1640.0;
                        var gv = (gy - offY) / (natH_val * vScale);
                        if (gv < 0 || gv > 1) continue;
                        for (var gx = stepGrid / 2; gx < output.width - 20; gx += stepGrid) {
                            var gu = (gx - offX) / (2200 * hScale);
                            if (gu < 0 || gu > 1) continue;

                            if (!isLand(gu, gv)) continue;

                            var gRect = { left: gx - 20, right: gx + 20, top: gy - 16, bottom: gy + 16 };
                            var gClash = false;
                            for (var oi = 0; oi < occupied.length; oi += 1) {
                                var o = occupied[oi];
                                if (gRect.left < o.right && gRect.right > o.left && gRect.top < o.bottom && gRect.bottom > o.top) {
                                    gClash = true;
                                    break;
                                }
                            }
                            if (gClash) continue;

                            // Priorité 1 : probe HKV (même logique que drawValues à l'écran)
                            var gVal = sampleProbe(currentProbe, gu, gv);
                            // Priorité 2 : décodage couleur depuis le canvas pixel
                            if (gVal === null && localSampler) {
                                var px = Math.min(Math.max(0, Math.round(gu * (localSampler.canvas.width - 1))), localSampler.canvas.width - 1);
                                var py = Math.min(Math.max(0, Math.round(gv * (localSampler.canvas.height - 1))), localSampler.canvas.height - 1);
                                var pix = localSampler.getImageData(px, py, 1, 1).data;
                                if (pix[3] >= 12) {
                                    var vPal = (window.getLayerPalette ? window.getLayerPalette(currentLayer) : null) || vLayer;
                                    gVal = valueFromColour(pix[0], pix[1], pix[2], vPal);
                                }
                            }
                            if (gVal === null || !Number.isFinite(gVal)) continue;

                            if ((currentLayer === 'pluie_1h' || currentLayer === 'pluie_cumul' || currentLayer === 'neige' || currentLayer === 'equivalent_eau_neige') && gVal < 0.2) continue;
                            if (currentLayer === 'mucape' && gVal < 40) continue;
                            if (currentLayer === 'graupel' && gVal < 0.1) continue;

                            var gStr = (currentLayer === 'pluie_1h' || currentLayer === 'pluie_cumul') ? (gVal < 10 ? gVal.toFixed(1) : String(Math.round(gVal))) : String(Math.round(gVal));

                            context.strokeStyle = '#000000';
                            context.lineWidth = 6.4;
                            context.strokeText(gStr, gx, gy);
                            context.fillStyle = getValueColour(gVal, currentLayer);
                            context.fillText(gStr, gx, gy);
                        }
                    }
                } catch (vErr) {}
            }


            return output;
        }

        function captureImage(format, isLandscape) {
            format = format || 'png';
            var canvas = composeCaptureCanvas(null, null, isLandscape);
            if (!canvas || !canvas.toBlob) {
                setToolHint('Capture indisponible pour ce navigateur.');
                return;
            }
            var mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
            var ext = format === 'jpeg' ? 'jpg' : 'png';
            canvas.toBlob(function (blob) {
                if (!blob) {
                    return;
                }
                var url = URL.createObjectURL(blob);
                var link = document.createElement('a');
                var layerLabel = manifest && manifest.layers && manifest.layers[currentLayer]
                    ? manifest.layers[currentLayer].label
                    : currentLayer;
                var slug = String(layerLabel || 'arome').toLowerCase()
                    .normalize('NFD').replace(/[̀-ͯ]/g, '')
                    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                link.href = url;
                link.download = ((document.getElementById('amfm-logo-navbar') && document.getElementById('amfm-logo-navbar').src.indexOf('mm') !== -1) ? 'MonsieurMeteo_' : 'MeteoClimatPro_') + (manifest ? manifest.model_name.replace(/[^a-zA-Z0-9]/g, '_') : 'AROME') + '_' + (slug || 'carte') + (isLandscape ? '_paysage_16x9' : '') + '_' + Date.now() + '.' + ext;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
            }, mimeType, format === 'jpeg' ? 0.92 : undefined);
        }

        // ────────────────────────────────────────────────────────────────────
        // EXPORT GIF ANIMÉ PROFESSIONNEL (avec modal & sélection d'échéances)
        // ────────────────────────────────────────────────────────────────────
        var gifModal = app.querySelector('[data-amfm-gif-modal]');
        var gifModalClose = app.querySelector('[data-amfm-gif-close]');
        var gifCustomRangeDiv = app.querySelector('[data-amfm-gif-custom-range]');
        var gifStartSelect = app.querySelector('[data-amfm-gif-start]');
        var gifEndSelect = app.querySelector('[data-amfm-gif-end]');
        var gifProgressBox = app.querySelector('[data-amfm-gif-progress-box]');
        var gifPercentText = app.querySelector('[data-amfm-gif-percent]');
        var gifProgressBar = app.querySelector('[data-amfm-gif-bar]');
        var gifStatusText = app.querySelector('[data-amfm-gif-status-text]');
        var gifSubmitBtn = app.querySelector('[data-amfm-gif-submit]');

        function openGifModal(requestedFraming) {
            var steps = availableSteps();
            if (!steps.length) {
                showError('Aucune échéance disponible pour le GIF.');
                return;
            }
            if (gifModal) {
                var framingToSelect = requestedFraming;
                if (!framingToSelect) {
                    framingToSelect = (transform && transform.scale > 1.08) ? 'screen' : 'full';
                }
                var framingRadio = gifModal.querySelector('input[name="gif-framing"][value="' + framingToSelect + '"]');
                if (framingRadio) framingRadio.checked = true;
                // Remplir les sélecteurs de plage personnalisée
                if (gifStartSelect && gifEndSelect) {
                    gifStartSelect.innerHTML = '';
                    gifEndSelect.innerHTML = '';
                    steps.forEach(function (step, i) {
                        var opt1 = document.createElement('option');
                        opt1.value = String(i);
                        opt1.textContent = 'H+' + String(step.lead_hour).padStart(2, '0');
                        gifStartSelect.appendChild(opt1);

                        var opt2 = document.createElement('option');
                        opt2.value = String(i);
                        opt2.textContent = 'H+' + String(step.lead_hour).padStart(2, '0');
                        if (i === steps.length - 1) opt2.selected = true;
                        gifEndSelect.appendChild(opt2);
                    });
                }
                if (gifProgressBox) gifProgressBox.style.display = 'none';
                if (gifSubmitBtn) {
                    gifSubmitBtn.disabled = false;
                    gifSubmitBtn.innerHTML = '<i class="fa-solid fa-download"></i> Lancer la Génération GIF';
                }
                gifModal.hidden = false;
            } else {
                startGifGeneration();
            }
        }

        if (gifModalClose) {
            gifModalClose.addEventListener('click', function () {
                if (gifModal) gifModal.hidden = true;
            });
        }
        if (gifModal) {
            gifModal.addEventListener('click', function (e) {
                if (e.target === gifModal) gifModal.hidden = true;
            });
            var rangeRadios = gifModal.querySelectorAll('input[name="gif-range"]');
            rangeRadios.forEach(function (radio) {
                radio.addEventListener('change', function () {
                    if (gifCustomRangeDiv) {
                        gifCustomRangeDiv.style.display = (radio.value === 'custom') ? 'flex' : 'none';
                    }
                });
            });
        }
        if (gifSubmitBtn) {
            gifSubmitBtn.addEventListener('click', function () {
                startGifGeneration();
            });
        }

        function startGifGeneration() {
            var allSteps = availableSteps();
            if (!allSteps.length) return;
            if (typeof window.GIF !== 'function') {
                showError('Bibliothèque gif.js non chargée.');
                return;
            }

            // Déterminer le cadrage choisi (Carte Complète ou Écran)
            var isScreen = false;
            var checkedFraming = gifModal ? gifModal.querySelector('input[name="gif-framing"]:checked') : null;
            if (checkedFraming) {
                isScreen = (checkedFraming.value === 'screen');
            }

            // Déterminer la plage d'échéances choisie
            var selectedRange = 'all';
            var checkedRange = gifModal ? gifModal.querySelector('input[name="gif-range"]:checked') : null;
            if (checkedRange) selectedRange = checkedRange.value;

            var filteredSteps = allSteps;
            if (selectedRange === '24h') {
                filteredSteps = allSteps.filter(function (s) { return Number(s.lead_hour) <= 24; });
            } else if (selectedRange === '48h') {
                filteredSteps = allSteps.filter(function (s) { return Number(s.lead_hour) <= 48; });
            } else if (selectedRange === 'custom') {
                var startIdx = gifStartSelect ? parseInt(gifStartSelect.value, 10) : 0;
                var endIdx = gifEndSelect ? parseInt(gifEndSelect.value, 10) : allSteps.length - 1;
                if (startIdx > endIdx) { var tmp = startIdx; startIdx = endIdx; endIdx = tmp; }
                filteredSteps = allSteps.slice(startIdx, endIdx + 1);
            }
            if (!filteredSteps.length) filteredSteps = allSteps;

            // Déterminer la vitesse
            var frameDelay = 1000;
            var checkedSpeed = gifModal ? gifModal.querySelector('input[name="gif-speed"]:checked') : null;
            if (checkedSpeed) frameDelay = parseInt(checkedSpeed.value, 10) || 1000;

            // Interface de progression
            if (gifProgressBox) gifProgressBox.style.display = 'block';
            if (gifSubmitBtn) {
                gifSubmitBtn.disabled = true;
                gifSubmitBtn.innerHTML = '<i class="fa-solid fa-hourglass-half fa-spin"></i> Génération en cours…';
            }
            [captureGifButton, captureGifScreenButton].forEach(function (btn) {
                if (!btn) return;
                btn.classList.add('is-loading');
                btn.innerHTML = '<i class="fa-solid fa-hourglass-half fa-spin"></i> <span>0%</span>';
            });

            // Dimensions GIF : ratio adapté selon Carte Complète (880 × 656) ou Cadrage Écran
            var gw = 880;
            var gh = 656;

            if (isScreen && viewport) {
                var vw = viewport.clientWidth || 960;
                var vh = viewport.clientHeight || 540;
                var maxDim = 960;
                if (vw >= vh) {
                    gw = maxDim;
                    gh = Math.round(maxDim * (vh / vw));
                } else {
                    gh = maxDim;
                    gw = Math.round(maxDim * (vw / vh));
                }
                if (gw % 2 !== 0) gw += 1;
                if (gh % 2 !== 0) gh += 1;
            }

            var workerAbsoluteUrl = new URL('js/gif.worker.js', window.location.href).href;
            var gifOptions = {
                quality: 10,
                width: gw,
                height: gh,
                workers: 2,
                workerScript: workerAbsoluteUrl
            };
            var gif = new window.GIF(gifOptions);
            var index = 0;

            function next() {
                if (index >= filteredSteps.length) {
                    if (gifStatusText) gifStatusText.innerHTML = '<i class="fa-solid fa-hourglass-half fa-spin"></i> Finalisation du fichier GIF…';
                    try {
                        gif.render();
                    } catch (renderErr) {
                        console.error('Erreur render GIF:', renderErr);
                        if (captureGifButton) {
                            captureGifButton.classList.remove('is-loading');
                            captureGifButton.innerHTML = '<i class="fa-solid fa-film"></i> <span>GIF</span>';
                        }
                        if (gifSubmitBtn) gifSubmitBtn.disabled = false;
                    }
                    return;
                }
                var step = filteredSteps[index];
                var img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = function () {
                    var fullCanvas = composeCaptureCanvas(step, img, isScreen);
                    if (fullCanvas) {
                        var gifCanvas = document.createElement('canvas');
                        gifCanvas.width = gw;
                        gifCanvas.height = gh;
                        var gctx = gifCanvas.getContext('2d');
                        gctx.drawImage(fullCanvas, 0, 0, gw, gh);
                        gif.addFrame(gifCanvas, { copy: true, delay: frameDelay });
                    }
                    index += 1;
                    var pct = Math.round((index / filteredSteps.length) * 50);
                    if (gifProgressBar) gifProgressBar.style.width = pct + '%';
                    if (gifPercentText) gifPercentText.textContent = pct + '%';
                    [captureGifButton, captureGifScreenButton].forEach(function (btn) {
                        if (btn) btn.innerHTML = '<i class="fa-solid fa-hourglass-half fa-spin"></i> <span>' + pct + '%</span>';
                    });
                    next();
                };
                img.onerror = function () {
                    index += 1;
                    next();
                };
                img.src = versioned(step.files[currentLayer]);
            }

            var layer = manifest && manifest.layers && manifest.layers[currentLayer];

            gif.on('progress', function (p) {
                var pct = 50 + Math.round(p * 50);
                if (gifProgressBar) gifProgressBar.style.width = pct + '%';
                if (gifPercentText) gifPercentText.textContent = pct + '%';
                if (captureGifButton) {
                    captureGifButton.innerHTML = '<i class="fa-solid fa-hourglass-half fa-spin"></i> <span>' + pct + '%</span>';
                }
            });
            gif.on('finished', function (blob) {
                try {
                    var currentLayerObj = manifest && manifest.layers && manifest.layers[currentLayer];
                    var slug = String(currentLayerObj ? currentLayerObj.label : 'animation').toLowerCase()
                        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                    var modelName = (manifest && manifest.model_name) ? manifest.model_name.replace(/[^a-zA-Z0-9]/g, '_') : 'AROME';
                    var prefix = (document.getElementById('amfm-logo-navbar') && document.getElementById('amfm-logo-navbar').src.indexOf('mm') !== -1) ? 'MonsieurMeteo_' : 'MeteoClimatPro_';
                    var filename = prefix + modelName + '_' + (slug || 'animation') + (isScreen ? '_ecran_' : '_') + Date.now() + '.gif';

                    var url = URL.createObjectURL(blob);
                    var link = document.createElement('a');
                    link.href = url;
                    link.download = filename;
                    link.rel = 'noopener';
                    document.body.appendChild(link);
                    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                    window.setTimeout(function () {
                        if (link.parentNode) {
                            link.parentNode.removeChild(link);
                        }
                        URL.revokeObjectURL(url);
                    }, 2000);
                } catch (finishErr) {
                    console.error('Erreur déclenchement téléchargement GIF:', finishErr);
                }

                if (gifModal) gifModal.hidden = true;
                if (gifProgressBox) gifProgressBox.style.display = 'none';
                if (gifSubmitBtn) {
                    gifSubmitBtn.disabled = false;
                    gifSubmitBtn.innerHTML = '<i class="fa-solid fa-download"></i> Télécharger le GIF';
                }
                if (captureGifButton) {
                    captureGifButton.classList.remove('is-loading');
                    captureGifButton.innerHTML = '<i class="fa-solid fa-film"></i> <span>GIF</span>';
                }
                if (captureGifScreenButton) {
                    captureGifScreenButton.classList.remove('is-loading');
                    captureGifScreenButton.innerHTML = '<i class="fa-solid fa-video"></i> <span>GIF Écran</span>';
                }
                setToolHint('GIF généré et téléchargé avec succès !');
            });
            if (typeof gif.on === 'function') {
                gif.on('abort', function () {
                    if (captureGifButton) {
                        captureGifButton.classList.remove('is-loading');
                        captureGifButton.innerHTML = '<i class="fa-solid fa-film"></i> <span>GIF</span>';
                    }
                    if (captureGifScreenButton) {
                        captureGifScreenButton.classList.remove('is-loading');
                        captureGifScreenButton.innerHTML = '<i class="fa-solid fa-video"></i> <span>GIF Écran</span>';
                    }
                    setToolHint('Génération du GIF interrompue.');
                });
            }
            next();
        }

        // ────────────────────────────────────────────────────────────────────
        // RESSOURCES CARTOGRAPHIQUES TIKTOK (1080×1920)
        // ────────────────────────────────────────────────────────────────────
        var tiktokAssets = null;
        function loadTiktokAssets() {
            if (tiktokAssets && tiktokAssets.maskMainland && tiktokAssets.maskMainland.complete && tiktokAssets.maskMainland.naturalWidth &&
                tiktokAssets.maskCorse && tiktokAssets.maskCorse.complete && tiktokAssets.maskCorse.naturalWidth &&
                tiktokAssets.white && tiktokAssets.white.complete && tiktokAssets.white.naturalWidth &&
                tiktokAssets.borders && tiktokAssets.borders.complete && tiktokAssets.borders.naturalWidth) {
                return Promise.resolve(tiktokAssets);
            }
            function loadImg(relPath) {
                return new Promise(function(resolve) {
                    var img = new Image();
                    img.crossOrigin = 'anonymous';
                    img.onload = function() { resolve(img); };
                    img.onerror = function() {
                        var fallbackUrl = 'https://raw.githubusercontent.com/mto-user84925/gfs-weather-map/main/' + relPath;
                        console.warn('Fallback GitHub Raw pour ' + relPath + ' -> ' + fallbackUrl);
                        var fbImg = new Image();
                        fbImg.crossOrigin = 'anonymous';
                        fbImg.onload = function() { resolve(fbImg); };
                        fbImg.onerror = function(err2) {
                            console.error('Erreur chargement final ' + relPath, err2);
                            resolve(null);
                        };
                        fbImg.src = fallbackUrl;
                    };
                    var absUrl = new URL(relPath, window.location.href).href;
                    img.src = absUrl + (absUrl.indexOf('?') === -1 ? '?' : '&') + 'v=' + Date.now();
                });
            }
            return Promise.all([
                loadImg('config/mask_france_mainland.png'),
                loadImg('config/mask_corse_original.png'),
                loadImg('config/white_france_tiktok.png'),
                loadImg('config/borders_france_tiktok.png')
            ]).then(function(results) {
                if (!results[0] || !results[1] || !results[2] || !results[3]) return null;
                tiktokAssets = {
                    maskMainland: results[0],
                    maskCorse: results[1],
                    white: results[2],
                    borders: results[3]
                };
                return tiktokAssets;
            });
        }
        loadTiktokAssets().catch(function() {});

        // ────────────────────────────────────────────────────────────────────
        // MOTEUR DE COMPOSITE SUR PÉRIODE & RENDU PHYSIQUE FLOAT32
        // ────────────────────────────────────────────────────────────────────
        var periodProbeCache = new Map();
        var paletteLutCache = new Map();

        function decodeProbeToFloat32(grid) {
            if (!grid) return null;
            if (grid.data) return grid.data;
            var len = grid.width * grid.height;
            var out = new Float32Array(len);
            var view = grid.view;
            if (!view) return null;
            var min = grid.minimum;
            var max = grid.maximum;
            var span = max - min;
            var offset = 16;
            for (var i = 0; i < len; i++) {
                var code = view.getUint16(offset + i * 2, true);
                if (code === 65535) {
                    out[i] = NaN;
                } else {
                    out[i] = min + (code / 65534) * span;
                }
            }
            return out;
        }

        function getOrBuildPaletteLut(layerKey) {
            var baseKey = layerKey || 'temperature';
            if (baseKey.indexOf('_periode') !== -1) {
                if (baseKey.indexOf('temperature_max') !== -1) baseKey = 'temperature_max_24h';
                else if (baseKey.indexOf('temperature_min') !== -1) baseKey = 'temperature_min_24h';
                else if (baseKey.indexOf('pluie') !== -1) baseKey = 'pluie_24h';
                else if (baseKey.indexOf('rafale') !== -1) baseKey = 'rafales_max_24h';
            }
            if (paletteLutCache.has(baseKey)) {
                return paletteLutCache.get(baseKey);
            }

            var pal = (window.getLayerPalette && window.getLayerPalette(baseKey)) || { stops: [] };
            var stops = (pal.stops || []).map(function(s) {
                var rgb = parseColour(s.color);
                return { value: Number(s.value), r: rgb[0], g: rgb[1], b: rgb[2] };
            });
            stops.sort(function(a, b) { return a.value - b.value; });

            var minR = -40, maxR = 60, step = 0.1;
            if (baseKey.indexOf('pluie') !== -1 || baseKey.indexOf('precipitations') !== -1) {
                minR = 0; maxR = 500; step = 0.1;
            } else if (baseKey.indexOf('rafale') !== -1 || baseKey.indexOf('vent') !== -1) {
                minR = 0; maxR = 300; step = 0.2;
            } else if (stops.length > 0) {
                minR = stops[0].value - 5;
                maxR = stops[stops.length - 1].value + 5;
                step = (maxR - minR) / 1000;
            }

            var transparentBelow = (pal.transparent_below !== null && pal.transparent_below !== undefined) ? pal.transparent_below : null;
            var numEntries = Math.floor((maxR - minR) / step) + 1;
            var lut = new Uint32Array(numEntries);

            for (var i = 0; i < numEntries; i++) {
                var val = minR + i * step;
                if (transparentBelow !== null && val <= transparentBelow) {
                    lut[i] = 0x00000000;
                    continue;
                }
                if (!stops.length) {
                    lut[i] = 0xffffffff;
                    continue;
                }
                var r = 0, g = 0, b = 0;
                if (val <= stops[0].value) {
                    r = stops[0].r; g = stops[0].g; b = stops[0].b;
                } else if (val >= stops[stops.length - 1].value) {
                    var last = stops[stops.length - 1];
                    r = last.r; g = last.g; b = last.b;
                } else {
                    for (var k = 0; k < stops.length - 1; k++) {
                        if (val >= stops[k].value && val <= stops[k + 1].value) {
                            var s0 = stops[k], s1 = stops[k + 1];
                            var f = (val - s0.value) / (s1.value - s0.value || 1);
                            r = Math.round(s0.r + f * (s1.r - s0.r));
                            g = Math.round(s0.g + f * (s1.g - s0.g));
                            b = Math.round(s0.b + f * (s1.b - s0.b));
                            break;
                        }
                    }
                }
                lut[i] = (255 << 24) | (b << 16) | (g << 8) | r;
            }

            var result = {
                lut: lut,
                minRange: minR,
                maxRange: maxR,
                step: step,
                invStep: 1 / step,
                numEntries: numEntries
            };
            paletteLutCache.set(baseKey, result);
            return result;
        }

        function renderFloatGridToCanvas(srcData, srcW, srcH, targetW, targetH, paletteLut) {
            var canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            var ctx = canvas.getContext('2d');
            var imgData = ctx.createImageData(targetW, targetH);
            var u32 = new Uint32Array(imgData.data.buffer);

            var lut = paletteLut.lut;
            var minR = paletteLut.minRange;
            var maxR = paletteLut.maxRange;
            var invStep = paletteLut.invStep;
            var maxIdx = paletteLut.numEntries - 1;

            var scaleX = (srcW - 1) / (targetW - 1);
            var scaleY = (srcH - 1) / (targetH - 1);

            var idx = 0;
            for (var ty = 0; ty < targetH; ty++) {
                var sy = ty * scaleY;
                var y0 = Math.floor(sy);
                var y1 = Math.min(y0 + 1, srcH - 1);
                var fy = sy - y0;
                var ify = 1 - fy;
                var row0 = y0 * srcW;
                var row1 = y1 * srcW;

                for (var tx = 0; tx < targetW; tx++) {
                    var sx = tx * scaleX;
                    var x0 = Math.floor(sx);
                    var x1 = Math.min(x0 + 1, srcW - 1);
                    var fx = sx - x0;
                    var ifx = 1 - fx;

                    var v00 = srcData[row0 + x0];
                    var v10 = srcData[row0 + x1];
                    var v01 = srcData[row1 + x0];
                    var v11 = srcData[row1 + x1];

                    var val = (v00 * ifx + v10 * fx) * ify + (v01 * ifx + v11 * fx) * fy;

                    if (isNaN(val) || val < minR) {
                        u32[idx++] = 0;
                    } else if (val >= maxR) {
                        u32[idx++] = lut[maxIdx];
                    } else {
                        var lIdx = ((val - minR) * invStep) | 0;
                        u32[idx++] = lut[lIdx];
                    }
                }
            }
            ctx.putImageData(imgData, 0, 0);
            return canvas;
        }

        function getSourceLayerForPeriodParam(paramKey) {
            if (!manifest || !manifest.layers) return paramKey;
            if (paramKey.indexOf('temperature_max') !== -1) {
                return manifest.layers['temperature_max_24h'] ? 'temperature_max_24h' : 'temperature';
            }
            if (paramKey.indexOf('temperature_min') !== -1) {
                return manifest.layers['temperature_min_24h'] ? 'temperature_min_24h' : 'temperature';
            }
            if (paramKey.indexOf('pluie') !== -1 || paramKey.indexOf('precipitations') !== -1) {
                return manifest.layers['pluie_24h'] ? 'pluie_24h' : (manifest.layers['pluie_cumul'] ? 'pluie_cumul' : 'pluie_1h');
            }
            if (paramKey.indexOf('rafale') !== -1 || paramKey.indexOf('vent') !== -1) {
                return manifest.layers['rafales_max_24h'] ? 'rafales_max_24h' : 'rafales';
            }
            return paramKey;
        }

        function getPeriodParamMeta(paramKey) {
            if (paramKey.indexOf('temperature_max') !== -1) {
                return { label: 'Températures maximales Tx', unit: '°C', operation: 'max' };
            }
            if (paramKey.indexOf('temperature_min') !== -1) {
                return { label: 'Températures minimales Tn', unit: '°C', operation: 'min' };
            }
            if (paramKey.indexOf('pluie') !== -1 || paramKey.indexOf('precipitations') !== -1) {
                return { label: 'Cumul de précipitations', unit: 'mm', operation: 'sum' };
            }
            if (paramKey.indexOf('rafale') !== -1 || paramKey.indexOf('vent') !== -1) {
                return { label: 'Rafales de vent maximales', unit: 'km/h', operation: 'max' };
            }
            return { label: 'Synthèse Période', unit: '', operation: 'max' };
        }

        function getDailyStepsForParam(paramKey) {
            if (!manifest || !manifest.steps) return [];
            var sourceLayer = getSourceLayerForPeriodParam(paramKey);
            var steps = manifest.steps.filter(function(s) {
                return s && s.probes && s.probes[sourceLayer];
            });
            if (steps.length >= 2) return steps;
            steps = manifest.steps.filter(function(s) {
                return s && s.files && s.files[sourceLayer];
            });
            if (steps.length >= 2) return steps;
            return getTiktokSteps(sourceLayer);
        }

        function formatDateFr(isoDateStr) {
            if (!isoDateStr) return '';
            try {
                var d = new Date(isoDateStr);
                var day = String(d.getDate()).padStart(2, '0');
                var month = String(d.getMonth() + 1).padStart(2, '0');
                return day + '/' + month;
            } catch(e) {
                return (isoDateStr || '').slice(0, 10);
            }
        }

        function computePeriodComposite(paramKey, startDayIdx, endDayIdx) {
            if (!manifest || !manifest.steps) {
                return Promise.reject(new Error('Manifeste non disponible'));
            }
            var sourceLayer = getSourceLayerForPeriodParam(paramKey);
            var meta = getPeriodParamMeta(paramKey);
            var dailySteps = getDailyStepsForParam(paramKey);
            if (!dailySteps || !dailySteps.length) {
                return Promise.reject(new Error('Aucune échéance quotidienne trouvée pour ce paramètre'));
            }

            var sIdx = clamp(startDayIdx, 0, dailySteps.length - 1);
            var eIdx = clamp(endDayIdx, sIdx, dailySteps.length - 1);
            var targetSteps = dailySteps.slice(sIdx, eIdx + 1);

            var loadPromises = targetSteps.map(function(step) {
                var path = step.probes && step.probes[sourceLayer];
                if (!path) return Promise.resolve(null);
                var fullUrl = versioned(path);
                if (periodProbeCache.has(fullUrl)) {
                    return Promise.resolve(periodProbeCache.get(fullUrl));
                }
                return fetchBuffer(fullUrl)
                    .then(decompressIfNeeded)
                    .then(parseProbe)
                    .then(function(grid) {
                        var f32 = decodeProbeToFloat32(grid);
                        var res = { width: grid.width, height: grid.height, data: f32 };
                        periodProbeCache.set(fullUrl, res);
                        return res;
                    })
                    .catch(function(err) {
                        console.warn('Erreur chargement probe période:', path, err);
                        return null;
                    });
            });

            return Promise.all(loadPromises).then(function(results) {
                var valid = results.filter(function(r) { return r && r.data; });
                if (!valid.length) {
                    throw new Error('Données physiques (probes) indisponibles pour la période');
                }

                var width = valid[0].width;
                var height = valid[0].height;
                var len = width * height;
                var composite = new Float32Array(len);
                var op = meta.operation;

                for (var i = 0; i < len; i++) {
                    if (op === 'max') {
                        var mVal = -Infinity;
                        for (var g = 0; g < valid.length; g++) {
                            var v = valid[g].data[i];
                            if (!isNaN(v) && v > mVal) mVal = v;
                        }
                        composite[i] = (mVal === -Infinity) ? NaN : mVal;
                    } else if (op === 'min') {
                        var minVal = Infinity;
                        for (var g = 0; g < valid.length; g++) {
                            var v = valid[g].data[i];
                            if (!isNaN(v) && v < minVal) minVal = v;
                        }
                        composite[i] = (minVal === Infinity) ? NaN : minVal;
                    } else if (op === 'sum') {
                        var sVal = 0, has = false;
                        for (var g = 0; g < valid.length; g++) {
                            var v = valid[g].data[i];
                            if (!isNaN(v)) { sVal += v; has = true; }
                        }
                        composite[i] = has ? sVal : NaN;
                    }
                }

                var globalMin = Infinity, globalMax = -Infinity;
                for (var i = 0; i < len; i++) {
                    var cv = composite[i];
                    if (!isNaN(cv)) {
                        if (cv < globalMin) globalMin = cv;
                        if (cv > globalMax) globalMax = cv;
                    }
                }

                var lutInfo = getOrBuildPaletteLut(sourceLayer);
                var compositeCanvas = renderFloatGridToCanvas(composite, width, height, 2200, 1640, lutInfo);

                var compositeProbe = {
                    width: width,
                    height: height,
                    minimum: globalMin,
                    maximum: globalMax,
                    data: composite
                };

                var startStep = targetSteps[0];
                var endStep = targetSteps[targetSteps.length - 1];
                var dStart = formatDateFr(startStep.valid_time);
                var dEnd = formatDateFr(endStep.valid_time);

                return {
                    canvas: compositeCanvas,
                    probe: compositeProbe,
                    minVal: globalMin,
                    maxVal: globalMax,
                    dateStartStr: dStart,
                    dateEndStr: dEnd,
                    numDays: targetSteps.length,
                    targetSteps: targetSteps,
                    sourceLayer: sourceLayer,
                    label: meta.label,
                    unit: meta.unit,
                    operation: meta.operation
                };
            });
        }

        // ────────────────────────────────────────────────────────────────────
        // RENDU TIKTOK UNIFIÉ 1080×1920 (Cartouches TV, Lignes 11px, Valeurs 82px)
        // ────────────────────────────────────────────────────────────────────
        function renderTiktokCardToCanvas(options) {
            var img = options.img;
            var probe = options.probe || null;
            var layerKey = options.layerKey || currentLayer;
            var titleText = options.titleText;
            var modelText = options.modelText;
            var runText = options.runText;
            var dateText = options.dateText;
            var leadTag = options.leadTag;
            var assets = options.assets;
            var tiktokStyle = options.tiktokStyle || 'clean';
            var includeFronts = (options.includeFronts !== undefined) ? options.includeFronts : true;
            var includeBranding = (tiktokStyle === 'broadcast');
            var includeValues = !!options.includeValues;
            var layoutMode = options.layoutMode || 'bureau';

            var isFranceDomain = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
            var composeCanvas = null;
            var cCanvas = null;
            var frontsData = null;

            if (isFranceDomain && assets && assets.maskMainland && assets.maskCorse && assets.white && assets.borders) {
                // 1. Calque métropole masqué
                var mCanvas = document.createElement('canvas');
                mCanvas.width = 2200;
                mCanvas.height = 1640;
                var mCtx = mCanvas.getContext('2d');
                mCtx.drawImage(img, 0, 0, 2200, 1640);
                mCtx.globalCompositeOperation = 'destination-in';
                mCtx.drawImage(assets.maskMainland, 0, 0, 2200, 1640);

                // 2. Calque Corse masqué
                cCanvas = document.createElement('canvas');
                cCanvas.width = 2200;
                cCanvas.height = 1640;
                var cCtx = cCanvas.getContext('2d');
                cCtx.drawImage(img, 0, 0, 2200, 1640);
                cCtx.globalCompositeOperation = 'destination-in';
                cCtx.drawImage(assets.maskCorse, 0, 0, 2200, 1640);

                // 3. Assemblage 2200×1640
                composeCanvas = document.createElement('canvas');
                composeCanvas.width = 2200;
                composeCanvas.height = 1640;
                var compCtx = composeCanvas.getContext('2d');
                // compCtx.drawImage(assets.white, 0, 0, 2200, 1640); // Fond transparent pour overlay TikTok
                compCtx.drawImage(mCanvas, 0, 0, 2200, 1640);
                compCtx.drawImage(cCanvas, -150, 0, 2200, 1640); // Corse décalée de -150px
                compCtx.drawImage(assets.borders, 0, 0, 2200, 1640);

                // 4. Lignes TV broadcast (7px sur master 2200px ≈ 3.4px effectif à 1080px)
                if (includeFronts) {
                    frontsData = computeTvFrontsData(img, layerKey, assets.maskMainland);
                    if (frontsData && frontsData.lines && frontsData.lines.length) {
                        var fCanvas = document.createElement('canvas');
                        fCanvas.width = 2200;
                        fCanvas.height = 1640;
                        var fCtx = fCanvas.getContext('2d');
                        fCtx.lineCap = 'round';
                        fCtx.lineJoin = 'round';
                        fCtx.shadowColor = 'rgba(0, 0, 0, 0.80)';
                        fCtx.shadowBlur = 9;
                        fCtx.shadowOffsetX = 2.5;
                        fCtx.shadowOffsetY = 2.5;
                        fCtx.strokeStyle = '#ffffff';
                        fCtx.lineWidth = 7;

                        for (var li = 0; li < frontsData.lines.length; li++) {
                            var line = frontsData.lines[li];
                            if (line.length < 2) continue;
                            fCtx.beginPath();
                            fCtx.moveTo(line[0][0] * 2200, line[0][1] * 1640);
                            for (var pi = 1; pi < line.length; pi++) {
                                fCtx.lineTo(line[pi][0] * 2200, line[pi][1] * 1640);
                            }
                            fCtx.stroke();
                        }

                        var mfCanvas = document.createElement('canvas');
                        mfCanvas.width = 2200;
                        mfCanvas.height = 1640;
                        var mfCtx = mfCanvas.getContext('2d');
                        mfCtx.drawImage(fCanvas, 0, 0);
                        mfCtx.globalCompositeOperation = 'destination-in';
                        mfCtx.drawImage(assets.maskMainland, 0, 0);
                        compCtx.drawImage(mfCanvas, 0, 0);
                    }
                }
            } else if (includeFronts) {
                frontsData = computeTvFrontsData(img, layerKey, null);
            }

            // 5. Cadrage et centrage sur canevas TikTok 1080×1920 (fond 100% transparent pour incrustation vidéo)
            var ttCanvas = document.createElement('canvas');
            ttCanvas.width = 1080;
            ttCanvas.height = 1920;
            var ttCtx = ttCanvas.getContext('2d');
            ttCtx.clearRect(0, 0, 1080, 1920);

            var cropX = 310, cropY = 173, cropW = 1395, cropH = 1282;
            var targetW = 1040;
            var targetH = Math.round(targetW * (cropH / cropW));
            var targetX = Math.round((1080 - targetW) / 2);
            var targetY = Math.round((1920 - targetH) / 2);

            if (composeCanvas) {
                ttCtx.drawImage(composeCanvas, cropX, cropY, cropW, cropH, targetX, targetY, targetW, targetH);
            } else {
                var natW = img.naturalWidth || img.width || 2200;
                var natH = img.naturalHeight || img.height || 1640;
                targetH = Math.round(targetW * (natH / natW));
                targetY = Math.round((1920 - targetH) / 2);
                ttCtx.drawImage(img, 0, 0, natW, natH, targetX, targetY, targetW, targetH);
            }

            var ttOccupied = [];
            if (includeBranding) {
                ttOccupied.push({ left: 1080 - 36 - 340 - 20, right: 1080, top: 0, bottom: 180 });
                ttOccupied.push({ left: 0, right: 1080, top: 1540, bottom: 1920 });
            }

            // 6. Cartouches TV broadcast (Badges)
            if (includeFronts && frontsData && frontsData.badges && frontsData.badges.length) {
                var allBadgesToDraw = frontsData.badges.slice();
                if (cCanvas && assets && assets.maskCorse && window.getLayerPalette && typeof valueFromColour === 'function') {
                    try {
                        var corseSampler = cCanvas.getContext('2d');
                        var cPix = corseSampler.getImageData(1760, 1310, 1, 1).data;
                        if (cPix[3] > 20) {
                            var cVal = valueFromColour(cPix[0], cPix[1], cPix[2], window.getLayerPalette(layerKey));
                            if (cVal !== null && Number.isFinite(cVal)) {
                                var isRainCorse = (layerKey.indexOf('pluie') !== -1 || layerKey.indexOf('precipitations') !== -1);
                                if (isRainCorse && cVal < 0.8) {
                                    // Pas de cartouche 0 mm sur la Corse sans pluie
                                } else {
                                    var cLabel = '';
                                    if (layerKey.indexOf('temperature') !== -1) {
                                        var c0 = Math.floor(cVal / 2) * 2;
                                        var c1 = c0 + 2;
                                        cLabel = c0 + ' à ' + c1 + ' °C';
                                    } else if (isRainCorse) {
                                        var cr0 = Math.max(0, Math.floor(cVal / 5) * 5);
                                        cLabel = (cVal < 1 ? '< 1 mm' : (cr0 === 0 ? '< 5 mm' : (cr0 + ' à ' + (cr0 + 5) + ' mm')));
                                    } else if (layerKey.indexOf('vent') !== -1 || layerKey.indexOf('rafales') !== -1) {
                                        var cw0 = Math.floor(cVal / 10) * 10;
                                        cLabel = cw0 + ' à ' + (cw0 + 10) + ' km/h';
                                    } else {
                                        var uName = (window.getLayerPalette && window.getLayerPalette(layerKey) && window.getLayerPalette(layerKey).unit) || '';
                                        cLabel = Math.round(cVal) + (uName ? (' ' + uName) : '°');
                                    }
                                    allBadgesToDraw.push({
                                        u: 1710 / 2200,
                                        v: 1310 / 1640,
                                        label: cLabel,
                                        isCorse: true
                                    });
                                }
                            }
                        }
                    } catch(eCorse) {}
                }

                allBadgesToDraw.sort(function(a, b) {
                    if (a.isHotspot && !b.isHotspot) return -1;
                    if (!a.isHotspot && b.isHotspot) return 1;
                    if (a.isCorse && !b.isCorse) return -1;
                    if (!a.isCorse && b.isCorse) return 1;
                    if (a.isColdspot && !b.isColdspot) return -1;
                    if (!a.isColdspot && b.isColdspot) return 1;
                    return (b.clearance || 0) - (a.clearance || 0);
                });

                var bFontSize = 50;
                ttCtx.font = 'bold ' + bFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

                for (var bi = 0; bi < allBadgesToDraw.length; bi++) {
                    var badge = allBadgesToDraw[bi];
                    var cx = badge.u * 2200;
                    var cy = badge.v * 1640;
                    if (badge.isCorse) cx -= 300;
                    if (badge.isBretagne) cx += 60;
                    var bx = targetX + (cx - cropX) * (targetW / cropW);
                    var by = targetY + (cy - cropY) * (targetH / cropH);

                    if (bx < 60 || bx > 1020 || by < targetY + 25 || by > targetY + targetH - 25) continue;

                    if (badge.isSynoptic) {
                        var radius = 72;
                        var discColor = (badge.actionType === 'D') ? '#0284c7' : '#dc2626';
                        var ptwEst = 145;
                        var estPbw = ptwEst + 40;
                        var estPbh = 62;
                        var estPby = by + radius + 34;

                        var bRect = {
                            left: bx - Math.max(radius, estPbw / 2) - 14,
                            right: bx + Math.max(radius, estPbw / 2) + 14,
                            top: by - radius - 14,
                            bottom: estPby + estPbh / 2 + 14
                        };
                        var clash = false;
                        for (var oi = 0; oi < ttOccupied.length; oi++) {
                            var occ = ttOccupied[oi];
                            if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                clash = true;
                                break;
                            }
                        }
                        if (clash) continue;
                        ttOccupied.push(bRect);

                        ttCtx.save();
                        ttCtx.shadowColor = 'rgba(0, 0, 0, 0.88)';
                        ttCtx.shadowBlur = 18;
                        ttCtx.shadowOffsetX = 5;
                        ttCtx.shadowOffsetY = 5;
                        ttCtx.fillStyle = discColor;
                        ttCtx.strokeStyle = '#ffffff';
                        ttCtx.lineWidth = 7.0;
                        ttCtx.beginPath();
                        ttCtx.arc(bx, by, radius, 0, Math.PI * 2);
                        ttCtx.fill();
                        ttCtx.stroke();

                        ttCtx.shadowColor = 'transparent';
                        ttCtx.shadowBlur = 0;
                        ttCtx.fillStyle = '#ffffff';
                        ttCtx.font = '900 86px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                        ttCtx.textAlign = 'center';
                        ttCtx.textBaseline = 'middle';
                        ttCtx.fillText(badge.actionType, bx, by + 1.5);

                        if (badge.pressureText) {
                            ttCtx.font = '900 48px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                            var ptw = ttCtx.measureText(badge.pressureText).width;
                            var pbw = ptw + 40;
                            var pbh = 62;
                            var pby = by + radius + 34;

                            ttCtx.shadowColor = 'rgba(0, 0, 0, 0.82)';
                            ttCtx.shadowBlur = 14;
                            ttCtx.shadowOffsetX = 4;
                            ttCtx.shadowOffsetY = 4;
                            ttCtx.fillStyle = 'rgba(10, 14, 24, 0.96)';
                            ttCtx.strokeStyle = '#ffffff';
                            ttCtx.lineWidth = 4.0;
                            ttCtx.beginPath();
                            if (typeof ttCtx.roundRect === 'function') ttCtx.roundRect(bx - pbw / 2, pby - pbh / 2, pbw, pbh, 16);
                            else ttCtx.rect(bx - pbw / 2, pby - pbh / 2, pbw, pbh);
                            ttCtx.fill();
                            ttCtx.stroke();

                            ttCtx.shadowColor = 'transparent';
                            ttCtx.shadowBlur = 0;
                            ttCtx.fillStyle = '#ffffff';
                            ttCtx.fillText(badge.pressureText, bx, pby + 3.5);
                        }
                        ttCtx.restore();
                    } else {
                        var text = badge.label;
                        var curFontSize = 42;
                        ttCtx.font = 'bold ' + curFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                        var tw = ttCtx.measureText(text).width;
                        var padX = 20, padY = 11;
                        var bw = Math.max(185, tw + padX * 2);
                        var bh = curFontSize + padY * 2;
                        var rad = 14;

                        // Clamp pour que les cartouches ne mordent JAMAIS sur la frontière est ou la droite
                        var isCorseBadge = !!badge.isCorse;
                        var maxRight = isCorseBadge ? 970 : 830;
                        var minLeft = 70;
                        if (bx + bw / 2 > maxRight) {
                            bx = maxRight - bw / 2;
                        }
                        if (bx - bw / 2 < minLeft) {
                            bx = minLeft + bw / 2;
                        }

                        var bRect = {
                            left: bx - bw / 2 - 8,
                            right: bx + bw / 2 + 8,
                            top: by - bh / 2 - 8,
                            bottom: by + bh / 2 + 8
                        };
                        var clash = false;
                        for (var oi = 0; oi < ttOccupied.length; oi++) {
                            var occ = ttOccupied[oi];
                            if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                clash = true;
                                break;
                            }
                        }
                        if (clash) continue;
                        ttOccupied.push(bRect);

                        ttCtx.save();
                        ttCtx.shadowColor = 'rgba(0, 0, 0, 0.85)';
                        ttCtx.shadowBlur = 14;
                        ttCtx.shadowOffsetX = 4.5;
                        ttCtx.shadowOffsetY = 4.5;
                        ttCtx.fillStyle = 'rgba(18, 22, 32, 0.95)';
                        ttCtx.strokeStyle = '#ffffff';
                        ttCtx.lineWidth = 3.5;
                        ttCtx.beginPath();
                        if (typeof ttCtx.roundRect === 'function') {
                            ttCtx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, rad);
                        } else {
                            ttCtx.rect(bx - bw / 2, by - bh / 2, bw, bh);
                        }
                        ttCtx.fill();
                        ttCtx.stroke();

                        ttCtx.shadowColor = 'transparent';
                        ttCtx.shadowBlur = 0;
                        ttCtx.fillStyle = '#ffffff';
                        ttCtx.textAlign = 'center';
                        ttCtx.textBaseline = 'middle';
                        ttCtx.fillText(text, bx, by + 4);
                        ttCtx.restore();
                    }
                }
            }

            // 7. Incrustation des valeurs numériques TV (82px)
            if (includeValues && places && places.length) {
                var samplerCtx = null;
                var imgData = null;
                var layerPal = (window.getLayerPalette && window.getLayerPalette(layerKey));
                if (!probe) {
                    samplerCtx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
                    samplerCtx.canvas.width = img.width || 2200;
                    samplerCtx.canvas.height = img.height || 1640;
                    samplerCtx.drawImage(img, 0, 0);
                    imgData = samplerCtx.getImageData(0, 0, samplerCtx.canvas.width, samplerCtx.canvas.height).data;
                }

                var isTemp = (layerKey.indexOf('temperature') !== -1);
                var valsData = [];

                if (layoutMode === 'bureau') {
                    var bureauCities = [
                        ["Paris", 48.85, 2.35], ["Brest", 48.39, -4.48], ["Rennes", 48.11, -1.67],
                        ["Cherbourg", 49.63, -1.62], ["Rouen", 49.44, 1.10], ["Lille", 50.62, 3.05],
                        ["Boulogne-sur-Mer", 50.726, 1.614], ["Reims", 49.25, 4.03], ["Metz", 49.11, 6.17],
                        ["Nantes", 47.21, -1.55], ["Tours", 47.39, 0.68], ["Auxerre", 47.79, 3.57],
                        ["Chaumont", 48.11, 5.14], ["Strasbourg", 48.57, 7.75], ["Bourges", 47.08, 2.39],
                        ["Belfort", 47.63, 6.86], ["Limoges", 45.83, 1.26], ["Vichy", 46.12, 3.42],
                        ["Lyon", 45.76, 4.83], ["Pontarlier", 46.90, 6.35], ["La Rochelle", 46.16, -1.15],
                        ["Bordeaux", 44.83, -0.57], ["Biarritz", 43.48, -1.56], ["Tarbes", 43.23, 0.07],
                        ["Toulouse", 43.60, 1.44], ["Aurillac", 44.92, 2.44], ["Montélimar", 44.55, 4.75],
                        ["Gap", 44.55, 6.07], ["Perpignan", 42.69, 2.89], ["Montpellier", 43.61, 3.87],
                        ["Marseille", 43.296, 5.381], ["Amiens", 49.894, 2.295], ["Nice", 43.71, 7.26],
                        ["Ajaccio", 41.92, 8.73], ["Bastia", 42.69, 9.45], ["Alençon", 48.43, 0.09],
                        ["Bourg-St-Maurice", 45.62, 6.77], ["Chalon/Saône", 46.78, 4.85], ["Agen", 44.20, 0.61]
                    ];

                    for (var bpi = 0; bpi < bureauCities.length; bpi++) {
                        var c = bureauCities[bpi];
                        var coords = projectCoords(c[1], c[2]);
                        var u = coords.u, v = coords.v;
                        if (u < 0 || u > 1 || v < 0 || v > 1) continue;

                        var val = null;
                        if (probe) {
                            val = sampleProbe(probe, u, v);
                        } else if (imgData) {
                            var px = Math.round(u * (samplerCtx.canvas.width - 1));
                            var py = Math.round(v * (samplerCtx.canvas.height - 1));
                            var pidx = (py * samplerCtx.canvas.width + px) * 4;
                            if (imgData[pidx + 3] > 12) {
                                val = valueFromColour(imgData[pidx], imgData[pidx + 1], imgData[pidx + 2], layerPal);
                            }
                        }
                        if (val === null || !Number.isFinite(val)) continue;
                        if (layerKey.indexOf('pluie') !== -1 || layerKey.indexOf('neige') !== -1) {
                            if (val < 0.2) continue;
                        }

                        var cx = u * 2200;
                        var cy = v * 1640;
                        var isCorse = (c[2] > 8.4 && c[1] < 43.1);
                        if (isCorse) cx -= 150;

                        var tx = targetX + (cx - cropX) * (targetW / cropW);
                        var ty = targetY + (cy - cropY) * (targetH / cropH);

                        var bRect = { left: tx - 50, right: tx + 50, top: ty - 34, bottom: ty + 34 };
                        var clash = false;
                        for (var oi = 0; oi < ttOccupied.length; oi++) {
                            var occ = ttOccupied[oi];
                            if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                clash = true;
                                break;
                            }
                        }
                        if (clash) continue;
                        ttOccupied.push(bRect);
                        valsData.push({ text: String(Math.round(val)), val: Math.round(val), tx: tx, ty: ty });
                    }
                } else {
                    var tvCities = [
                        "Paris", "Lille", "Brest", "Strasbourg", "Lyon", "Bordeaux",
                        "Marseille", "Nice", "Toulouse", "Nantes", "Rennes", "Clermont-Ferrand",
                        "Dijon", "Montpellier", "Perpignan", "Biarritz", "Limoges", "Tours",
                        "Reims", "Ajaccio", "Cherbourg-en-Cotentin", "Caen", "Amiens",
                        "Bourges", "Poitiers", "La Rochelle", "Aurillac", "Metz", "Bastia",
                        "Rouen", "Besançon", "Pau", "Grenoble"
                    ];
                    var targetPlaces = [];
                    for (var tvi = 0; tvi < tvCities.length; tvi++) {
                        var cName = tvCities[tvi];
                        for (var pi = 0; pi < places.length; pi++) {
                            if (places[pi][0] === cName) { targetPlaces.push(places[pi]); break; }
                        }
                    }

                    var placedBoxes = [];
                    var shifts = [
                        { dx: 0, dy: 0 }, { dx: 0, dy: -22 }, { dx: 0, dy: 22 }, { dx: -24, dy: 0 }, { dx: 24, dy: 0 },
                        { dx: -22, dy: -22 }, { dx: 22, dy: -22 }, { dx: -22, dy: 22 }, { dx: 22, dy: 22 }
                    ];

                    for (var pi = 0; pi < targetPlaces.length; pi++) {
                        var place = targetPlaces[pi];
                        var coords = projectCoords(Number(place[2]), Number(place[3]));
                        var u = coords.u, v = coords.v;
                        if (u < 0 || u > 1 || v < 0 || v > 1) continue;

                        var val = null;
                        if (probe) {
                            val = sampleProbe(probe, u, v);
                        } else if (imgData) {
                            var px = Math.round(u * (samplerCtx.canvas.width - 1));
                            var py = Math.round(v * (samplerCtx.canvas.height - 1));
                            var pidx = (py * samplerCtx.canvas.width + px) * 4;
                            if (imgData[pidx + 3] > 12) {
                                val = valueFromColour(imgData[pidx], imgData[pidx + 1], imgData[pidx + 2], layerPal);
                            }
                        }
                        if (val === null || !Number.isFinite(val)) continue;
                        if (layerKey.indexOf('pluie') !== -1 || layerKey.indexOf('neige') !== -1) {
                            if (val < 0.2) continue;
                        }

                        var cx = u * 2200;
                        var cy = v * 1640;
                        var isCorse = Number(place[3]) > 8.4 && Number(place[2]) < 43.1;
                        if (isCorse) cx -= 150;

                        var tx = targetX + (cx - cropX) * (targetW / cropW);
                        var ty = targetY + (cy - cropY) * (targetH / cropH);
                        var strVal = String(Math.round(val));
                        var bWidth = (strVal.length > 2 ? 104 : 88);
                        var bHeight = 74;

                        var bestPos = null;
                        for (var si = 0; si < shifts.length; si++) {
                            var nx = tx + shifts[si].dx;
                            var ny = ty + shifts[si].dy;
                            var rect = { x1: nx - bWidth / 2, y1: ny - bHeight / 2, x2: nx + bWidth / 2, y2: ny + bHeight / 2 };
                            var collides = false;
                            for (var oi = 0; oi < ttOccupied.length; oi++) {
                                var occ = ttOccupied[oi];
                                if (rect.x1 < occ.right && rect.x2 > occ.left && rect.y1 < occ.bottom && rect.y2 > occ.top) {
                                    collides = true; break;
                                }
                            }
                            if (!collides) {
                                for (var bi = 0; bi < placedBoxes.length; bi++) {
                                    var b = placedBoxes[bi];
                                    if (rect.x1 < b.x2 + 8 && rect.x2 > b.x1 - 8 && rect.y1 < b.y2 + 8 && rect.y2 > b.y1 - 8) {
                                        collides = true; break;
                                    }
                                }
                            }
                            if (!collides) {
                                bestPos = { x: nx, y: ny, rect: rect };
                                break;
                            }
                        }
                        if (!bestPos) continue;
                        placedBoxes.push(bestPos.rect);
                        valsData.push({ text: strVal, val: Math.round(val), tx: bestPos.x, ty: bestPos.y });
                    }
                }

                var minCityVal = Infinity, maxCityVal = -Infinity;
                if (valsData.length > 0) {
                    for (var i = 0; i < valsData.length; i++) {
                        if (valsData[i].val < minCityVal) minCityVal = valsData[i].val;
                        if (valsData[i].val > maxCityVal) maxCityVal = valsData[i].val;
                    }
                }

                ttCtx.textAlign = 'center';
                ttCtx.textBaseline = 'middle';
                ttCtx.font = '900 82px "Arial Black", Arial, sans-serif';
                ttCtx.lineWidth = 16;
                ttCtx.strokeStyle = '#ffffff';
                ttCtx.shadowColor = 'rgba(0, 0, 0, 0.75)';
                ttCtx.shadowBlur = 8;
                ttCtx.shadowOffsetX = 6;
                ttCtx.shadowOffsetY = 6;

                for (var i = 0; i < valsData.length; i++) {
                    ttCtx.strokeText(valsData[i].text, valsData[i].tx, valsData[i].ty);
                }

                ttCtx.shadowColor = 'transparent';
                ttCtx.shadowBlur = 0;
                ttCtx.shadowOffsetX = 0;
                ttCtx.shadowOffsetY = 0;

                var isRainL = (layerKey.indexOf('pluie') !== -1 || layerKey.indexOf('precip') !== -1);
                var isWindL = (layerKey.indexOf('vent') !== -1 || layerKey.indexOf('rafale') !== -1);

                for (var i = 0; i < valsData.length; i++) {
                    var v = valsData[i];
                    if (isTemp) {
                        if (v.val === minCityVal && minCityVal !== maxCityVal) ttCtx.fillStyle = '#0078D7';
                        else if (v.val === maxCityVal && minCityVal !== maxCityVal) ttCtx.fillStyle = '#E81123';
                        else ttCtx.fillStyle = '#000000';
                    } else if (isWindL) {
                        if (v.val === maxCityVal && maxCityVal > 0) ttCtx.fillStyle = '#E81123';
                        else ttCtx.fillStyle = '#000000';
                    } else if (isRainL) {
                        if (v.val === maxCityVal && maxCityVal > 0) ttCtx.fillStyle = '#E81123';
                        else ttCtx.fillStyle = '#000000';
                    } else {
                        ttCtx.fillStyle = '#000000';
                    }
                    ttCtx.fillText(v.text, v.tx, v.ty);
                }
            }

            // 8. Habillage Broadcast (Logo officiel et légende en bas, SANS bandeau titre supérieur)
            if (includeBranding) {
                ttCtx.save();
                var pLabel = titleText || (manifest && manifest.layers && manifest.layers[layerKey] ? manifest.layers[layerKey].label : layerKey);
                var pUnit = (window.getLayerPalette && window.getLayerPalette(layerKey) && window.getLayerPalette(layerKey).unit) || '';

                // Logo officiel en haut à droite (sans bandeau titre à gauche)
                if (logoImage && logoImage.complete && logoImage.naturalWidth) {
                    var logoW = 340;
                    var logoH = Math.round(logoW * logoImage.naturalHeight / logoImage.naturalWidth);
                    var logoX = 1080 - 36 - logoW;
                    var logoY = 48;
                    ttCtx.shadowColor = 'rgba(0, 0, 0, 0.85)';
                    ttCtx.shadowBlur = 12;
                    ttCtx.shadowOffsetX = 3;
                    ttCtx.shadowOffsetY = 3;
                    ttCtx.drawImage(logoImage, logoX, logoY, logoW, logoH);
                }

                if (typeof window.getLayerPalette === 'function' && typeof window.paletteTicks === 'function') {
                    try {
                        var legW = 960, legH = 100;
                        var legX = (1080 - legW) / 2;
                        var legY = 1580;

                        ttCtx.shadowColor = 'rgba(0, 0, 0, 0.7)';
                        ttCtx.shadowBlur = 12;
                        ttCtx.fillStyle = 'rgba(7, 11, 20, 0.95)';
                        ttCtx.strokeStyle = 'rgba(0, 210, 255, 0.7)';
                        ttCtx.lineWidth = 2.5;
                        ttCtx.beginPath();
                        if (typeof ttCtx.roundRect === 'function') ttCtx.roundRect(legX, legY, legW, legH, 18);
                        else ttCtx.rect(legX, legY, legW, legH);
                        ttCtx.fill();
                        ttCtx.stroke();

                        ttCtx.shadowColor = 'transparent';
                        ttCtx.shadowBlur = 0;
                        ttCtx.fillStyle = '#ffffff';
                        ttCtx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                        ttCtx.textAlign = 'center';
                        ttCtx.textBaseline = 'alphabetic';
                        ttCtx.fillText(pLabel + (pUnit ? ' (' + pUnit + ')' : ''), legX + legW / 2, legY + 34);

                        var pal = window.getLayerPalette(layerKey);
                        var stops = pal && pal.stops ? pal.stops : [];
                        var low = (pal && pal.transparent_below !== null && pal.transparent_below !== undefined) ? pal.transparent_below : (stops.length ? stops[0].value : 0);
                        var max = stops.length ? stops[stops.length - 1].value : 1;
                        var span = (max - low) || 1;
                        var barX = legX + 30;
                        var barW = legW - 60;
                        var barY = legY + 48;

                        var gradient = ttCtx.createLinearGradient(barX, 0, barX + barW, 0);
                        stops.forEach(function (s) {
                            var pos = Math.max(0, Math.min(1, (Number(s.value) - low) / span));
                            gradient.addColorStop(pos, s.color);
                        });
                        ttCtx.fillStyle = gradient;
                        ttCtx.beginPath();
                        if (typeof ttCtx.roundRect === 'function') ttCtx.roundRect(barX, barY, barW, 20, 10);
                        else ttCtx.rect(barX, barY, barW, 20);
                        ttCtx.fill();
                        ttCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
                        ttCtx.lineWidth = 1.5;
                        ttCtx.stroke();

                        ttCtx.fillStyle = '#eaf1ff';
                        ttCtx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                        var ticks = window.paletteTicks(layerKey);
                        ticks.forEach(function (tick, i) {
                            var tx = barX + (ticks.length > 1 ? i / (ticks.length - 1) : 0.5) * barW;
                            ttCtx.fillText(String(tick), tx, barY + 38);
                        });
                    } catch (eLeg) {}
                }

                ttCtx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ttCtx.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                ttCtx.textAlign = 'center';
                ttCtx.fillText('MÉTÉO FRANCE & CORSE • MÉTÉO-CLIMAT PRO', 540, 1860);
                ttCtx.restore();
            }

            return ttCanvas;
        }

        // ────────────────────────────────────────────────────────────────────
        // GESTION DU PACK TIKTOK QUOTIDIEN & SYNTHÈSE PÉRIODE
        // ────────────────────────────────────────────────────────────────────
        function getTiktokSteps(layerKey) {
            var all = availableSteps();
            if (!all || !all.length) return [];
            if (all.length <= 20) return all.slice(0, 16);

            var daysMap = {};
            var dayKeys = [];
            all.forEach(function(s) {
                var dateStr = (s.valid_time || '').slice(0, 10);
                if (!dateStr) dateStr = 'day_' + Math.floor(s.lead_hour / 24);
                if (!daysMap[dateStr]) {
                    daysMap[dateStr] = [];
                    dayKeys.push(dateStr);
                }
                daysMap[dateStr].push(s);
            });

            var selected = [];
            dayKeys.slice(0, 16).forEach(function(dKey) {
                var daySteps = daysMap[dKey];
                if (!daySteps || !daySteps.length) return;
                var chosen = daySteps[0];
                if (layerKey && (layerKey.indexOf('cumul') !== -1 || layerKey.indexOf('pluie_24h') !== -1 || layerKey.indexOf('neige_24h') !== -1)) {
                    chosen = daySteps[daySteps.length - 1];
                } else {
                    var bestDiff = 999;
                    daySteps.forEach(function(s) {
                        var h = 12;
                        if (s.valid_time) h = new Date(s.valid_time).getUTCHours();
                        else h = s.lead_hour % 24;
                        var diff = Math.abs(h - 14);
                        if (diff < bestDiff) {
                            bestDiff = diff;
                            chosen = s;
                        }
                    });
                }
                selected.push(chosen);
            });
            return selected.length >= 5 ? selected.slice(0, 16) : all.slice(0, 16);
        }

        function getTiktokSelectedRange(totalSteps) {
            var pSel = document.getElementById('tiktok-period-select');
            var pVal = pSel ? pSel.value : '3j';
            var startIdx = 0;
            var endIdx = Math.min(2, totalSteps - 1);

            if (pVal === '24h') {
                endIdx = 0;
            } else if (pVal === '3j') {
                endIdx = Math.min(2, totalSteps - 1);
            } else if (pVal === '5j') {
                endIdx = Math.min(4, totalSteps - 1);
            } else if (pVal === '7j') {
                endIdx = Math.min(6, totalSteps - 1);
            } else if (pVal === '10j') {
                endIdx = Math.min(9, totalSteps - 1);
            } else if (pVal === 'all') {
                endIdx = totalSteps - 1;
            } else if (pVal === 'custom') {
                var sSel = document.getElementById('tiktok-start-day');
                var eSel = document.getElementById('tiktok-end-day');
                if (sSel && eSel) {
                    startIdx = parseInt(sSel.value, 10) || 0;
                    endIdx = parseInt(eSel.value, 10) || 0;
                    if (endIdx < startIdx) endIdx = startIdx;
                }
            }
            return {
                start: clamp(startIdx, 0, totalSteps - 1),
                end: clamp(endIdx, 0, totalSteps - 1),
                count: Math.max(1, clamp(endIdx, 0, totalSteps - 1) - clamp(startIdx, 0, totalSteps - 1) + 1)
            };
        }

        var isTiktokGenerating = false;
        function downloadTiktokPack() {
            if (isTiktokGenerating) return;
            if (typeof window.JSZip !== 'function') {
                setToolHint('Module de compression ZIP en cours de chargement…');
                return;
            }

            var allSteps = getTiktokSteps(currentLayer);
            if (!allSteps || !allSteps.length) {
                setToolHint('Aucune échéance disponible pour le pack TikTok.');
                return;
            }

            var range = getTiktokSelectedRange(allSteps.length);
            var steps = allSteps.slice(range.start, range.end + 1);

            isTiktokGenerating = true;
            var origBtnHtml = captureTiktokButton ? captureTiktokButton.innerHTML : '';
            if (captureTiktokButton) {
                captureTiktokButton.classList.add('is-loading');
                captureTiktokButton.disabled = true;
                captureTiktokButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>0/' + steps.length + '</span>';
            }

            function resetBtn() {
                isTiktokGenerating = false;
                if (captureTiktokButton) {
                    captureTiktokButton.classList.remove('is-loading');
                    captureTiktokButton.disabled = false;
                    captureTiktokButton.innerHTML = origBtnHtml;
                }
            }

            loadTiktokAssets().then(function(assets) {
                if (!assets) {
                    alert('Erreur : les masques cartographiques TikTok sont momentanément inaccessibles.');
                    resetBtn();
                    return;
                }

                var zip = new window.JSZip();
                var index = 0;
                var tiktokStyleRadio = document.querySelector('input[name="tiktok-style"]:checked');
                var tiktokStyle = tiktokStyleRadio ? tiktokStyleRadio.value : 'broadcast';
                var includeValues = document.getElementById('tiktok-values-checkbox') ? document.getElementById('tiktok-values-checkbox').checked : true;
                var includeFronts = document.getElementById('tiktok-fronts-checkbox') ? document.getElementById('tiktok-fronts-checkbox').checked : frontsVisible;
                var layoutMode = document.getElementById('tiktok-layout-select') ? document.getElementById('tiktok-layout-select').value : 'bureau';
                var modelTitle = (manifest && manifest.model_name) ? manifest.model_name : 'GFS France 0.25°';
                var runLabel = (manifest && manifest.run_time) ? ('Run ' + String(manifest.run_time).slice(11, 16) + 'Z') : '';

                function processNext() {
                    if (index >= steps.length) {
                        if (captureTiktokButton) {
                            captureTiktokButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>ZIP…</span>';
                        }
                        var layerSlug = (manifest && manifest.layers && manifest.layers[currentLayer] ? manifest.layers[currentLayer].label : currentLayer)
                            .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                        var zipName = 'pack-tiktok-' + (layerSlug || 'meteo') + '-' + steps.length + 'j.zip';
                        zip.generateAsync({ type: 'blob' }).then(function(blob) {
                            var url = URL.createObjectURL(blob);
                            var link = document.createElement('a');
                            link.href = url;
                            link.download = zipName;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
                            resetBtn();
                            setToolHint('Pack TikTok ' + steps.length + ' cartes (J+' + range.start + ' à J+' + range.end + ') téléchargé avec succès !');
                        }).catch(function(err) {
                            console.error('Erreur génération ZIP:', err);
                            resetBtn();
                        });
                        return;
                    }

                    var step = steps[index];
                    var stepNum = index + 1;
                    if (captureTiktokButton) {
                        captureTiktokButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>' + stepNum + '/' + steps.length + '</span>';
                    }

                    var fileUrl = step.files && step.files[currentLayer];
                    if (!fileUrl) {
                        index += 1;
                        processNext();
                        return;
                    }

                    var img = new Image();
                    img.crossOrigin = 'anonymous';
                    img.onload = function() {
                        var fullDateText = '';
                        if (step.valid_time) {
                            try {
                                fullDateText = validityFormat.format(new Date(step.valid_time)).replace(':', 'h');
                            } catch (e) {
                                fullDateText = new Date(step.valid_time).toLocaleDateString('fr-FR');
                            }
                        }
                        var currentLeadTag = 'J+' + (range.start + index);
                        var layer = manifest && manifest.layers && manifest.layers[currentLayer];
                        var prettyLabel = layer ? layer.label : currentLayer;

                        var ttCanvas = renderTiktokCardToCanvas({
                            img: img,
                            probe: null,
                            layerKey: currentLayer,
                            titleText: prettyLabel,
                            modelText: modelTitle,
                            runText: runLabel,
                            dateText: fullDateText + ' (' + currentLeadTag + ')',
                            leadTag: currentLeadTag,
                            assets: assets,
                            tiktokStyle: tiktokStyle,
                            includeValues: includeValues,
                            includeFronts: includeFronts,
                            layoutMode: layoutMode
                        });

                        var dateStr = (step.valid_time || '').slice(0, 10);
                        var numPrefix = (index + 1 < 10 ? '0' + (index + 1) : '' + (index + 1));
                        var fileName = numPrefix + '_carte-meteo-' + (currentLayer || 'param') + '-' + currentLeadTag + (dateStr ? '_' + dateStr : '') + '.png';

                        ttCanvas.toBlob(function(blob) {
                            if (blob) zip.file(fileName, blob);
                            index += 1;
                            processNext();
                        }, 'image/png');
                    };
                    img.onerror = function() {
                        console.warn('Erreur chargement étape TikTok:', step);
                        index += 1;
                        processNext();
                    };
                    img.src = versioned(fileUrl);
                }

                processNext();
            });
        }

        var isTiktokSummaryGenerating = false;
        function downloadTiktokSummaryCard() {
            if (isTiktokSummaryGenerating) return;
            var btn = document.getElementById('btn-tiktok-summary') || app.querySelector('[data-amfm-capture-tiktok-summary]');
            var origHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Synthèse 1080p…</span>';
            }

            isTiktokSummaryGenerating = true;
            function resetSummaryBtn() {
                isTiktokSummaryGenerating = false;
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            }

            var paramKey = 'temperature_max_periode';
            if (isPeriodMode) {
                paramKey = periodParam;
            } else if (currentLayer.indexOf('temperature_min') !== -1) {
                paramKey = 'temperature_min_periode';
            } else if (currentLayer.indexOf('pluie') !== -1 || currentLayer.indexOf('precipitations') !== -1) {
                paramKey = 'pluie_periode';
            } else if (currentLayer.indexOf('rafale') !== -1 || currentLayer.indexOf('vent') !== -1) {
                paramKey = 'rafales_max_periode';
            } else if (currentLayer.indexOf('temperature') !== -1) {
                paramKey = 'temperature_max_periode';
            }

            var dailySteps = getDailyStepsForParam(paramKey);
            if (!dailySteps || !dailySteps.length) {
                setToolHint('Aucune donnée quotidienne disponible pour ce paramètre.');
                resetSummaryBtn();
                return;
            }

            var range = getTiktokSelectedRange(dailySteps.length);

            loadTiktokAssets().then(function(assets) {
                if (!assets) {
                    alert('Erreur : les masques cartographiques TikTok sont momentanément inaccessibles.');
                    resetSummaryBtn();
                    return;
                }

                computePeriodComposite(paramKey, range.start, range.end).then(function(compRes) {
                    var tiktokStyleRadio = document.querySelector('input[name="tiktok-style"]:checked');
                    var tiktokStyle = tiktokStyleRadio ? tiktokStyleRadio.value : 'broadcast';
                    var includeValues = document.getElementById('tiktok-values-checkbox') ? document.getElementById('tiktok-values-checkbox').checked : true;
                    var includeFronts = document.getElementById('tiktok-fronts-checkbox') ? document.getElementById('tiktok-fronts-checkbox').checked : frontsVisible;
                    var layoutMode = document.getElementById('tiktok-layout-select') ? document.getElementById('tiktok-layout-select').value : 'bureau';

                    var modelTitle = (manifest && manifest.model_name) ? manifest.model_name : 'GFS France 0.25°';
                    var runLabel = (manifest && manifest.run_time) ? ('Run ' + String(manifest.run_time).slice(11, 16) + 'Z') : '';

                    var ttCanvas = renderTiktokCardToCanvas({
                        img: compRes.canvas,
                        probe: compRes.probe,
                        layerKey: compRes.sourceLayer,
                        titleText: compRes.label,
                        modelText: modelTitle,
                        runText: runLabel,
                        dateText: 'SYNTHÈSE ' + compRes.numDays + ' JOURS • DU ' + compRes.dateStartStr + ' AU ' + compRes.dateEndStr,
                        leadTag: 'J+' + range.start + (range.end > range.start ? (' à J+' + range.end) : ''),
                        assets: assets,
                        tiktokStyle: tiktokStyle,
                        includeValues: includeValues,
                        includeFronts: includeFronts,
                        layoutMode: layoutMode
                    });

                    var cleanParam = paramKey.replace('_periode', '').replace(/_/g, '-');
                    var dStartClean = (compRes.targetSteps[0].valid_time || '').slice(0, 10);
                    var fileName = 'synthese-tiktok-' + cleanParam + '-' + compRes.numDays + 'j_' + dStartClean + '.png';

                    ttCanvas.toBlob(function(blob) {
                        if (!blob) {
                            resetSummaryBtn();
                            return;
                        }
                        var url = URL.createObjectURL(blob);
                        var link = document.createElement('a');
                        link.href = url;
                        link.download = fileName;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
                        resetSummaryBtn();
                        setToolHint('Carte Synthèse TikTok (' + compRes.numDays + ' jours) téléchargée avec succès !');
                    }, 'image/png');
                }).catch(function(err) {
                    console.error('Erreur calcul synthèse TikTok:', err);
                    alert('Erreur lors du calcul de la synthèse : ' + (err.message || err));
                    resetSummaryBtn();
                });
            });
        }

        // ────────────────────────────────────────────────────────────────────
        // ÉTAT & CONTRÔLEUR DU MODE PÉRIODE (BANDEAU SUPÉRIEUR CARTE)
        // ────────────────────────────────────────────────────────────────────
        var isPeriodMode = false;
        var currentPeriodInfo = null;
        var periodParam = 'temperature_max_periode';
        var periodStartDay = 0;
        var periodEndDay = 2;
        var periodCompositeCanvas = null;
        var periodCompositeProbe = null;
        var isPeriodComputing = false;

        function populatePeriodDaySelects() {
            var dailySteps = getDailyStepsForParam(periodParam);
            var startSel = document.getElementById('amfm-period-start');
            var endSel = document.getElementById('amfm-period-end');
            var ttStartSel = document.getElementById('tiktok-start-day');
            var ttEndSel = document.getElementById('tiktok-end-day');
            if (!dailySteps || !dailySteps.length) return;

            var html = '';
            for (var i = 0; i < dailySteps.length; i++) {
                var s = dailySteps[i];
                var d = new Date(s.valid_time);
                var dayOffset = Math.floor(s.lead_hour / 24);
                var leadTag = (dayOffset === 0) ? "J+0" : ("J+" + dayOffset);
                var dateStr = '';
                try {
                    dateStr = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(d);
                } catch(e) {
                    dateStr = (s.valid_time || '').slice(0, 10);
                }
                var optText = dateStr + ' (' + leadTag + ')';
                html += '<option value="' + i + '">' + optText + '</option>';
            }

            if (startSel) {
                var prevS = startSel.value;
                startSel.innerHTML = html;
                if (prevS && parseInt(prevS, 10) < dailySteps.length) startSel.value = prevS;
                else startSel.value = '0';
            }
            if (endSel) {
                var prevE = endSel.value;
                endSel.innerHTML = html;
                if (prevE && parseInt(prevE, 10) < dailySteps.length) endSel.value = prevE;
                else endSel.value = String(Math.min(2, dailySteps.length - 1));
            }
            if (ttStartSel) {
                ttStartSel.innerHTML = html;
                ttStartSel.value = '0';
            }
            if (ttEndSel) {
                ttEndSel.innerHTML = html;
                ttEndSel.value = String(Math.min(2, dailySteps.length - 1));
            }
        }

        function syncTiktokPeriodUI() {
            var ttSel = document.getElementById('tiktok-period-select');
            var ttBadge = document.getElementById('tiktok-period-badge');
            var customRow = document.getElementById('tiktok-custom-range-row');
            if (!ttSel) return;
            var val = ttSel.value;
            if (customRow) customRow.style.display = (val === 'custom') ? 'flex' : 'none';
            if (ttBadge) {
                var txt = '3 jours';
                if (val === '24h') txt = '24h';
                else if (val === '5j') txt = '5 jours';
                else if (val === '7j') txt = '7 jours';
                else if (val === '10j') txt = '10 jours';
                else if (val === 'all') txt = 'Tout le run';
                else if (val === 'custom') txt = 'Personnalisée';
                ttBadge.textContent = txt;
            }
        }

        function activatePeriodMode(optionalParam) {
            if (optionalParam) {
                periodParam = optionalParam;
                var pParamSel = document.getElementById('amfm-period-param-select');
                if (pParamSel) {
                    var valToSet = optionalParam;
                    if (valToSet === 'temperature_max_periode') valToSet = 'temperature_max_24h';
                    else if (valToSet === 'temperature_min_periode') valToSet = 'temperature_min_24h';
                    else if (valToSet === 'pluie_periode') valToSet = 'pluie_24h';
                    else if (valToSet === 'rafales_max_periode') valToSet = 'rafales_max_24h';
                    pParamSel.value = valToSet;
                }
            }
            var bar = document.getElementById('amfm-period-bar');
            if (bar) bar.style.display = 'flex';
            var btn = document.getElementById('btn-toggle-period');
            if (btn) {
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');
            }
            populatePeriodDaySelects();
            var sSel = document.getElementById('amfm-period-start');
            var eSel = document.getElementById('amfm-period-end');
            if (sSel && eSel) {
                periodStartDay = parseInt(sSel.value, 10) || 0;
                periodEndDay = parseInt(eSel.value, 10) || 2;
            }
            computeAndDisplayPeriodComposite();
        }

        function deactivatePeriodMode() {
            isPeriodMode = false;
            currentPeriodInfo = null;
            var bar = document.getElementById('amfm-period-bar');
            if (bar) bar.style.display = 'none';
            var btn = document.getElementById('btn-toggle-period');
            if (btn) {
                btn.classList.remove('is-active');
                btn.setAttribute('aria-pressed', 'false');
            }
            if (currentLayer && currentLayer.indexOf('_periode') !== -1) {
                if (currentLayer === 'temperature_max_periode') currentLayer = (manifest.layers && manifest.layers['temperature_max_24h']) ? 'temperature_max_24h' : 'temperature';
                else if (currentLayer === 'temperature_min_periode') currentLayer = (manifest.layers && manifest.layers['temperature_min_24h']) ? 'temperature_min_24h' : 'temperature';
                else if (currentLayer === 'pluie_periode') currentLayer = (manifest.layers && manifest.layers['pluie_24h']) ? 'pluie_24h' : ((manifest.layers && manifest.layers['pluie_cumul']) ? 'pluie_cumul' : 'pluie_1h');
                else if (currentLayer === 'rafales_max_periode') currentLayer = (manifest.layers && manifest.layers['rafales_max_24h']) ? 'rafales_max_24h' : 'rafales';
            }
            var dSel = document.getElementById('direct-layer-select');
            if (dSel) dSel.value = currentLayer;
            buildLegend();
            renderStep(currentStep);
        }

        var pendingPeriodCompute = false;
        function computeAndDisplayPeriodComposite() {
            if (isPeriodComputing) {
                pendingPeriodCompute = true;
                return;
            }
            isPeriodComputing = true;
            if (loading) loading.hidden = false;
            setToolHint('Calcul de la synthèse cartographique en cours…');

            computePeriodComposite(periodParam, periodStartDay, periodEndDay).then(function(compRes) {
                isPeriodComputing = false;
                if (loading) loading.hidden = true;
                if (pendingPeriodCompute) {
                    pendingPeriodCompute = false;
                    computeAndDisplayPeriodComposite();
                    return;
                }
                isPeriodMode = true;
                currentPeriodInfo = compRes;
                periodCompositeCanvas = compRes.canvas;
                periodCompositeProbe = compRes.probe;

                currentLayer = (periodParam.indexOf('_periode') !== -1) ? periodParam : (
                    periodParam.indexOf('max_24h') !== -1 ? 'temperature_max_periode' :
                    (periodParam.indexOf('min_24h') !== -1 ? 'temperature_min_periode' :
                    (periodParam.indexOf('pluie') !== -1 ? 'pluie_periode' :
                    (periodParam.indexOf('rafale') !== -1 ? 'rafales_max_periode' : periodParam)))
                );

                uploadWeatherImage(compRes.canvas);
                currentProbe = compRes.probe;

                var headline = app.querySelector('[data-amfm-headline]');
                if (headline) {
                    headline.innerHTML = '';
                    var layerSpan = document.createElement('span');
                    layerSpan.className = 'amfm-headline-layer';
                    layerSpan.textContent = compRes.label + ' (' + compRes.unit + ') — ';
                    headline.appendChild(layerSpan);
                    headline.appendChild(document.createTextNode('Période du ' + compRes.dateStartStr + ' au ' + compRes.dateEndStr + ' (' + compRes.numDays + ' jours)'));
                }

                if (badgeParam) {
                    badgeParam.textContent = compRes.label + ' (' + compRes.unit + ')';
                }
                if (badgeDate) {
                    badgeDate.innerHTML = 'Période : ' + compRes.dateStartStr + ' au ' + compRes.dateEndStr + ' <span class="amfm-badge-lead">(' + compRes.numDays + 'j)</span>';
                }
                if (validity) {
                    validity.textContent = 'Période : ' + compRes.dateStartStr + ' au ' + compRes.dateEndStr;
                }
                if (lead) {
                    lead.textContent = compRes.numDays + ' jours';
                }

                buildLegend();
                scheduleRender();
                setToolHint('Synthèse ' + compRes.label + ' (' + compRes.numDays + ' jours) affichée !');
            }).catch(function(err) {
                isPeriodComputing = false;
                if (loading) loading.hidden = true;
                if (pendingPeriodCompute) {
                    pendingPeriodCompute = false;
                    computeAndDisplayPeriodComposite();
                    return;
                }
                console.error('Erreur synthèse période:', err);
                setToolHint('Erreur lors du calcul de la synthèse.');
            });
        }

        function closeDiagram() {
            if (diagramPopup) {
                diagramPopup.hidden = true;
            }
            diagramLoadToken += 1;
        }

        function fetchDepartmentForDiagram(code) {
            if (departmentCache.has(code)) {
                return departmentCache.get(code);
            }
            var promise = fetchJson(baseUrl + '/departements/' + code + '.json')
                .catch(function (error) {
                    departmentCache.delete(code);
                    throw error;
                });
            departmentCache.set(code, promise);
            return promise;
        }

        function positionDiagramPopup(clientX, clientY) {
            if (!diagramPopup) {
                return;
            }
            var box = viewport.getBoundingClientRect();
            var left = clientX - box.left + 14;
            var top = clientY - box.top + 14;
            var width = diagramPopup.offsetWidth || 320;
            var height = diagramPopup.offsetHeight || 220;
            if (left + width > box.width - 8) {
                left = clientX - box.left - width - 14;
            }
            if (top + height > box.height - 8) {
                top = clientY - box.top - height - 14;
            }
            diagramPopup.style.left = Math.max(8, left) + 'px';
            diagramPopup.style.top = Math.max(8, top) + 'px';
        }

        function renderDiagramChart(name, forecastRows, columnIndex, pointIndex) {
            if (!diagramBody) {
                return;
            }
            diagramBody.replaceChildren();
            var temperatures = [];
            var rains = [];
            var hourLabels = [];
            forecastRows.slice(0, 30).forEach(function (row) {
                var values = row[1] && row[1][pointIndex];
                if (!values) {
                    return;
                }
                var date = new Date(row[0]);
                var tempIndex = columnIndex.temperature_c;
                var rainIndex = columnIndex.precipitation_mm;
                temperatures.push(typeof tempIndex === 'number' ? Number(values[tempIndex]) : null);
                rains.push(typeof rainIndex === 'number' ? Number(values[rainIndex]) : 0);
                hourLabels.push(String(date.getHours()).padStart(2, '0') + 'h');
            });
            var validTemps = temperatures.filter(function (value) { return Number.isFinite(value); });
            if (!validTemps.length) {
                diagramBody.appendChild(document.createTextNode('Aucune donnée exploitable pour ce point.'));
                return;
            }
            var width = 320;
            var height = 150;
            var margin = { left: 30, right: 10, top: 14, bottom: 20 };
            var innerWidth = width - margin.left - margin.right;
            var innerHeight = height - margin.top - margin.bottom;
            var minTemp = Math.min.apply(null, validTemps);
            var maxTemp = Math.max.apply(null, validTemps);
            if (minTemp === maxTemp) {
                minTemp -= 1;
                maxTemp += 1;
            }
            var maxRain = Math.max(1, Math.max.apply(null, rains.map(function (value) {
                return Number.isFinite(value) ? value : 0;
            })));
            var svgNs = 'http://www.w3.org/2000/svg';
            var svg = document.createElementNS(svgNs, 'svg');
            svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
            svg.setAttribute('class', 'amfm-diagram-svg');
            svg.setAttribute('role', 'img');
            svg.setAttribute('aria-label', 'Diagramme AROME pour ' + name);
            var count = temperatures.length;
            var stepX = count > 1 ? innerWidth / (count - 1) : 0;

            rains.forEach(function (value, index) {
                if (!Number.isFinite(value) || value <= 0) {
                    return;
                }
                var barHeight = value / maxRain * innerHeight * 0.55;
                var rect = document.createElementNS(svgNs, 'rect');
                rect.setAttribute('x', (margin.left + index * stepX - stepX * 0.3).toFixed(1));
                rect.setAttribute('y', (margin.top + innerHeight - barHeight).toFixed(1));
                rect.setAttribute('width', Math.max(1.5, stepX * 0.6).toFixed(1));
                rect.setAttribute('height', barHeight.toFixed(1));
                rect.setAttribute('class', 'amfm-diagram-rain');
                svg.appendChild(rect);
            });

            var points = temperatures.map(function (value, index) {
                if (!Number.isFinite(value)) {
                    return null;
                }
                var x = margin.left + index * stepX;
                var y = margin.top + innerHeight * (maxTemp - value) / (maxTemp - minTemp);
                return x.toFixed(1) + ',' + y.toFixed(1);
            }).filter(Boolean);
            if (points.length > 1) {
                var polyline = document.createElementNS(svgNs, 'polyline');
                polyline.setAttribute('points', points.join(' '));
                polyline.setAttribute('class', 'amfm-diagram-temp');
                svg.appendChild(polyline);
            }

            [0, count - 1].forEach(function (index) {
                if (index < 0 || !hourLabels[index]) {
                    return;
                }
                var text = document.createElementNS(svgNs, 'text');
                text.setAttribute('x', (margin.left + index * stepX).toFixed(1));
                text.setAttribute('y', (height - 5).toFixed(1));
                text.setAttribute('text-anchor', index === 0 ? 'start' : 'end');
                text.setAttribute('class', 'amfm-diagram-axis');
                text.textContent = hourLabels[index];
                svg.appendChild(text);
            });

            [minTemp, maxTemp].forEach(function (value) {
                var y = margin.top + innerHeight * (maxTemp - value) / (maxTemp - minTemp);
                var text = document.createElementNS(svgNs, 'text');
                text.setAttribute('x', (margin.left - 4).toFixed(1));
                text.setAttribute('y', (y + 3).toFixed(1));
                text.setAttribute('text-anchor', 'end');
                text.setAttribute('class', 'amfm-diagram-axis');
                text.textContent = Math.round(value) + '°';
                svg.appendChild(text);
            });

            diagramBody.appendChild(svg);
            var caption = document.createElement('p');
            caption.className = 'amfm-diagram-caption';
            caption.textContent = 'Température (ligne) et précipitations horaires (barres) — prochaines échéances AROME.';
            diagramBody.appendChild(caption);
        }

        function openDiagramAt(clientX, clientY) {
            var point = screenToLatLon(clientX, clientY);
            if (!point || !diagramPopup) {
                return;
            }
            var place = nearestPlace(point.latitude, point.longitude);
            if (!place || place.length < 6) {
                setToolHint('Aucune commune identifiée à cet endroit — essayez un point plus proche d’une ville.');
                return;
            }
            setToolHint('Cliquez sur la carte pour afficher le diagramme AROME du point choisi.');
            var name = String(place[0]);
            var communeCode = String(place[4]);
            var departmentCode = String(place[5]);
            var token = ++diagramLoadToken;
            diagramTitle.textContent = name;
            diagramPopup.hidden = false;
            diagramBody.replaceChildren();
            if (diagramStatus) {
                diagramStatus.hidden = false;
                diagramStatus.textContent = 'Chargement du diagramme…';
                diagramBody.appendChild(diagramStatus);
            }
            positionDiagramPopup(clientX, clientY);
            fetchDepartmentForDiagram(departmentCode)
                .then(function (departmentData) {
                    if (token !== diagramLoadToken) {
                        return;
                    }
                    var communes = departmentData.communes || [];
                    var commune = null;
                    for (var index = 0; index < communes.length; index += 1) {
                        if (String(communes[index][0]) === communeCode) {
                            commune = communes[index];
                            break;
                        }
                    }
                    if (!commune) {
                        diagramBody.replaceChildren(document.createTextNode('Commune introuvable dans les données du département.'));
                        return;
                    }
                    var columns = departmentData.columns && Array.isArray(departmentData.columns.values)
                        ? departmentData.columns.values
                        : [];
                    var columnIndex = {};
                    columns.forEach(function (columnName, columnPosition) {
                        columnIndex[columnName] = columnPosition;
                    });
                    var pointIndex = Number(commune[6]);
                    var lowerTime = Date.now() - 3600000;
                    var forecastRows = (departmentData.forecast || []).filter(function (step) {
                        return Array.isArray(step) && new Date(step[0]).getTime() >= lowerTime;
                    });
                    renderDiagramChart(name, forecastRows, columnIndex, pointIndex);
                    positionDiagramPopup(clientX, clientY);
                })
                .catch(function () {
                    if (token !== diagramLoadToken) {
                        return;
                    }
                    diagramBody.replaceChildren(document.createTextNode('Impossible de charger ce diagramme pour le moment.'));
                });
        }

        function showUnavailable(message) {
            if (unavailableBox) {
                if (unavailableText) {
                    unavailableText.textContent = message || 'Paramètre non disponible pour ce modèle';
                }
                unavailableBox.hidden = false;
            }
            if (legend) legend.hidden = true;
            hideProbe();
        }

        function clearUnavailable() {
            if (unavailableBox) {
                unavailableBox.hidden = true;
            }
        }

        function availableSteps() {
            if (!manifest || !Array.isArray(manifest.steps)) {
                return [];
            }
            return manifest.steps.filter(function (step) {
                if (!step || Number(step.lead_hour) < 0) return false;
                // ponytail: lead 0 pour la pluie est physiquement à 0 mm (carte 100% transparente) ; débuter dès la 1ère échéance active
                if ((currentLayer === 'pluie_1h' || currentLayer === 'pluie_cumul') && Number(step.lead_hour) === 0) {
                    return false;
                }
                if (currentLayer && step.files) {
                    return !!step.files[currentLayer];
                }
                return true;
            });
        }

        function initialStep(steps) {
            var threshold = Date.now() - 60 * 60 * 1000;
            for (var index = 0; index < steps.length; index += 1) {
                if (new Date(steps[index].valid_time).getTime() >= threshold) {
                    return index;
                }
            }
            return 0;
        }

        function setMenuOpen(open) {
            layerMenu.hidden = !open;
            menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            app.classList.toggle('is-layer-menu-open', open);
        }

        function refreshLayerMenu() {
            if (!manifest || !manifest.layers) return;
            var current = manifest.layers[currentLayer];
            if (currentLayerText) {
                currentLayerText.textContent = current ? current.label : 'Choisir une carte';
            }
            if (layerGrid) {
                layerGrid.querySelectorAll('[data-amfm-layer-key]').forEach(function (button) {
                    var active = button.dataset.amfmLayerKey === currentLayer;
                    button.classList.toggle('is-active', active);
                    button.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
            }
        }

        function buildLayerMenu() {
            if (!layerGrid || !manifest || !manifest.layers) return;
            var groupOrder = [
                'Températures',
                'Précipitations',
                'Vent',
                'Mer & Vagues',
                'Nuages et humidité',
                'Pression et géopotentiel',
                'Instabilité',
                'Relief',
                'Autres'
            ];
            var grouped = {};
            if (typeof layerGrid.replaceChildren === 'function') {
                layerGrid.replaceChildren();
            } else {
                layerGrid.innerHTML = '';
            }
            Object.keys(manifest.layers || {}).forEach(function (key) {
                // Les variantes de style (ex: geopotentiel_500_meteociel) sont pilotées
                // par le sélecteur de style, pas par le menu des couches
                if (key.indexOf('_meteociel') !== -1) { return; }
                if (currentModel === 'arpege' && (key === 'temperature' || key === 'temperature_ressentie' || key === 'point_rosee' || key === 'humidex' || key === 'temperature_min_24h' || key === 'temperature_max_24h')) {
                    return; // Masqué pour ARPEGE Europe (seule la T850 hPa est conservée)
                }
                var layer = manifest.layers[key];
                var group = layer.group || 'Autres';
                if (!grouped[group]) {
                    grouped[group] = [];
                }
                grouped[group].push({ key: key, layer: layer });
            });
            if (!manifest.layers[currentLayer]) {
                currentLayer = Object.keys(manifest.layers || {})[0] || '';
            }
            // S'assurer que tout groupe présent dans grouped est bien inclus
            Object.keys(grouped).forEach(function (g) {
                if (groupOrder.indexOf(g) === -1) {
                    groupOrder.push(g);
                }
            });
            groupOrder.forEach(function (group) {
                if (!grouped[group] || !grouped[group].length) {
                    return;
                }
                var section = document.createElement('section');
                section.className = 'amfm-layer-group';
                var title = document.createElement('h3');
                title.textContent = group;
                section.appendChild(title);
                grouped[group].forEach(function (entry) {
                    var button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'amfm-layer-option';
                    button.dataset.amfmLayerKey = entry.key;
                    button.setAttribute('aria-pressed', 'false');
                    var label = document.createElement('span');
                    label.textContent = entry.layer.label || entry.key;
                    var dot = document.createElement('i');
                    dot.setAttribute('aria-hidden', 'true');
                    button.appendChild(label);
                    button.appendChild(dot);
                    button.addEventListener('click', function () {
                        setLayer(entry.key);
                        if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
                            setMenuOpen(false);
                        }
                    });
                    section.appendChild(button);
                });
                layerGrid.appendChild(section);
            });
            refreshLayerMenu();
        }

        function applyPaletteStops() {
            if (!manifest || !manifest.layers || typeof window.getLayerPalette !== 'function') {
                return;
            }
            Object.keys(manifest.layers).forEach(function (key) {
                var layer = manifest.layers[key];
                var pal = window.getLayerPalette(key);
                if (!layer.stops || !layer.stops.length) {
                    layer.stops = pal.stops;
                }
                if (layer.transparent_below === undefined || layer.transparent_below === null) {
                    layer.transparent_below = pal.transparent_below;
                }
                if (!layer.unit && pal.unit) {
                    layer.unit = pal.unit;
                }
                if (layer.decimals === undefined || layer.decimals === null) {
                    layer.decimals = pal.decimals;
                }
                if (!layer.label && pal.label) {
                    layer.label = pal.label;
                }
            });
        }

        function buildLegend() {
            if (!legend || !manifest || !manifest.layers) return;
            var layer = (manifest && manifest.layers && manifest.layers[currentLayer]) || (window.WEATHER_PALETTES && window.WEATHER_PALETTES[currentLayer]);
            var labelEl = app.querySelector('[data-amfm-legend-label]');
            var unitEl = app.querySelector('[data-amfm-legend-unit]');
            var barEl = app.querySelector('[data-amfm-legend-bar]');
            var ticksEl = app.querySelector('[data-amfm-legend-ticks]');

            // Z500 : la légende (30 rectangles 492→612 dam) est INTÉGRÉE dans
            // l'image elle-même → masquer le panneau pour ne pas la recouvrir.
            var z500Embedded = (currentLayer === 'geopotentiel_500' ||
                                currentLayer === 'geopotentiel_500_meteociel');
            legend.hidden = z500Embedded;
            if (z500Embedded) {
                return;
            }

            if (labelEl && layer) labelEl.textContent = layer.label || 'Échelle';
            if (unitEl && layer) unitEl.textContent = layer.unit || '';

            if (barEl && typeof window.paletteGradientCSS === 'function') {
                barEl.style.background = window.paletteGradientCSS(currentLayer);
            }
            if (ticksEl && typeof window.paletteTicks === 'function') {
                ticksEl.innerHTML = window.paletteTicks(currentLayer).map(function (t) {
                    return '<span>' + t + '</span>';
                }).join('');
            }
        }

        function preloadNeighbour(steps, index) {
            var offsets = [-1, 1];
            if (index === steps.length - 1) offsets.push(-(steps.length - 1));
            if (index === 0) offsets.push(steps.length - 1);
            offsets.forEach(function (offset) {
                var targetIdx = (index + offset + steps.length) % steps.length;
                var neighbour = steps[targetIdx];
                if (!neighbour) return;
                if (neighbour.files && neighbour.files[currentLayer]) {
                    var preload = new Image();
                    preload.crossOrigin = 'anonymous';
                    preload.src = versioned(neighbour.files[currentLayer]);
                }
                if (neighbour.files && neighbour.files['pression']) {
                    var pSrc = versioned(neighbour.files['pression']);
                    if (!synopticPressionImages[pSrc]) {
                        var pPreload = new Image();
                        pPreload.crossOrigin = 'anonymous';
                        pPreload.onload = function () { synopticPressionImages[pSrc] = pPreload; };
                        pPreload.src = pSrc;
                        synopticPressionImages[pSrc] = pPreload;
                    }
                }
            });
        }

        function renderStep(index) {
            var steps = availableSteps();
            if (!steps.length) {
                showError('Aucune carte disponible pour ce paramètre.');
                return;
            }
            currentStep = clamp(index, 0, steps.length - 1);
            if (slider) {
                slider.max = String(steps.length - 1);
                slider.value = String(currentStep);
            }
            updateUrl();
            if (previousButton) previousButton.disabled = currentStep === 0;
            if (nextButton) nextButton.disabled = currentStep === steps.length - 1;

            var step = steps[currentStep];
            var date = new Date(step.valid_time);
            var is24h = (currentModel.indexOf('probabilites') !== -1) || 
                        (currentLayer.indexOf('_24h') !== -1) || 
                        (currentLayer.indexOf('prob_') === 0);
            var dayOffset = Math.floor(step.lead_hour / 24);
            var leadStr = '';
            var dateFormatted = '';

            if (is24h) {
                leadStr = (dayOffset === 0) ? "J+0 (Aujourd'hui)" :
                          (dayOffset === 1) ? "J+1 (Demain)" :
                          ('J+' + dayOffset);
                try {
                    var dOpt = { weekday: 'short', day: '2-digit', month: '2-digit' };
                    dateFormatted = new Intl.DateTimeFormat('fr-FR', dOpt).format(date) + ' (24h)';
                } catch (e) {
                    dateFormatted = date.toLocaleDateString('fr-FR') + ' (24h)';
                }
            } else {
                try {
                    dateFormatted = validityFormat.format(date).replace(':', 'h');
                } catch (e) {
                    dateFormatted = date.toLocaleTimeString('fr-FR');
                }
                leadStr = 'H+' + String(step.lead_hour).padStart(2, '0');
                if (dayOffset >= 1) {
                    leadStr = 'J+' + dayOffset + ' (' + leadStr + ')';
                }
            }
            if (validity) validity.textContent = dateFormatted;
            if (lead) lead.textContent = leadStr;
            var layer = manifest.layers[currentLayer];
            if (viewport) {
                viewport.setAttribute(
                    'aria-label',
                    (layer ? layer.label : 'Carte météo') + ' — ' + dateFormatted
                );
            }
            if (mapTitle) {
                mapTitle.textContent = (layer ? layer.label : 'Carte Météo') +
                    (layer && layer.unit ? ' (' + layer.unit + ')' : '');
            }
            if (mapDate) {
                mapDate.textContent = dateFormatted + ' (' + leadStr + ')';
            }
            // Ligne d'en-tête en haut à gauche : paramètre + échéance (comme météociel)
            var headline = app.querySelector('[data-amfm-headline]');
            if (headline) {
                var layerName = layer ? layer.label : currentLayer;
                var runLabel = '';
                try {
                    runLabel = runFormat.format(new Date(step.valid_time)).replace(':', 'h');
                } catch (e) {
                    runLabel = dateFormatted;
                }
                headline.innerHTML = '';
                var layerSpan = document.createElement('span');
                layerSpan.className = 'amfm-headline-layer';
                layerSpan.textContent = layerName +
                    (layer && layer.unit ? ' (' + layer.unit + ')' : '') + ' — ';
                headline.appendChild(layerSpan);
                headline.appendChild(document.createTextNode(runLabel + ' ' + leadStr));
            }

            // Mise à jour du cartouche intégré directement sur la carte (TV, Plein écran & Normal)
            if (badgeParam) {
                var prettyL = layer ? layer.label : currentLayer;
                var prettyU = (layer && layer.unit) ? ' (' + layer.unit + ')' : '';
                badgeParam.textContent = prettyL + prettyU;
            }
            if (badgeModel) {
                var mTitle = (manifest && manifest.model_name) ? manifest.model_name : 'Modèle météo';
                var rTag = '';
                if (manifest && manifest.run_time) {
                    try {
                        rTag = ' • Run ' + String(manifest.run_time).slice(11, 16) + 'Z';
                    } catch (e) {}
                }
                badgeModel.textContent = mTitle + rTag;
            }
            if (badgeDate) {
                badgeDate.innerHTML = dateFormatted + ' <span class="amfm-badge-lead">(' + leadStr + ')</span>';
            }

            clearError();
            clearUnavailable();
            if (loading) loading.hidden = false;
            hideProbe();
            var token = ++loadToken;
            var fileRel = step && step.files && step.files[currentLayer];
            if (!fileRel) {
                if (token === loadToken) {
                    if (loading) loading.hidden = true;
                    if (webgl) {
                        webgl.ready = false;
                    }
                    currentWeatherImage = null;
                    scheduleRender();
                    showUnavailable('Paramètre non disponible pour ce modèle');
                }
                return;
            }
            var nextSource = versioned(fileRel);
            if (step && step.files && step.files['pression']) {
                var pSrc = versioned(step.files['pression']);
                if (!synopticPressionImages[pSrc]) {
                    var pImg = new Image();
                    pImg.crossOrigin = 'anonymous';
                    pImg.onload = function () {
                        synopticPressionImages[pSrc] = pImg;
                        if (frontsVisible && (currentLayer.indexOf('geopotentiel') !== -1 || currentLayer.indexOf('pression') !== -1)) {
                            cachedFrontsKey = null;
                            cachedFrontsData = null;
                            scheduleRender();
                        }
                    };
                    pImg.src = pSrc;
                    synopticPressionImages[pSrc] = pImg;
                }
            }
            loadProbe(step);
            var loader = new Image();
            loader.crossOrigin = 'anonymous';
            loader.onload = function () {
                if (token !== loadToken) {
                    return;
                }
                clearUnavailable();
                uploadWeatherImage(loader);
                prepareImageSampler(loader);
                if (loading) loading.hidden = true;
                preloadNeighbour(steps, currentStep);
            };
            loader.onerror = function () {
                if (token === loadToken) {
                    if (loading) loading.hidden = true;
                    if (webgl) {
                        webgl.ready = false;
                    }
                    currentWeatherImage = null;
                    scheduleRender();
                    showUnavailable('Donnée non disponible pour cette échéance');
                }
            };
            loader.src = nextSource;
        }

        
        window.addEventListener('layerchange', function (e) {
            if (e.detail && e.detail.layer) {
                setLayer(e.detail.layer);
            }
        });

        // Centre vertical du viewport — le header flotte par-dessus la carte
        // (translucide), donc tous les zooms/pans/focus s'expriment par
        // rapport au centre de l'écran.
        function mapCenterY(height) {
            return (height || viewport.clientHeight) / 2;
        }

        function focusOnPoint(u, v, scale) {
            var w = viewport.clientWidth;
            var h = viewport.clientHeight;
            var s = (w / h) > (2200.0 / 1640.0) ?
                (w / 2200.0) : (h / 1640.0);
            var targetScale = clamp(scale || 1, 1, maxScale);
            transform.scale = targetScale;
            // Projection UNIQUE (même base que computeMapRect) : le point
            // (u,v) du raster se retrouve au centre du viewport.
            transform.x = 2200.0 * s * targetScale * (0.5 - u);
            transform.y = 1640.0 * s * targetScale * (0.5 - v);
            applyTransform();
        }

        var regionSelect = app.querySelector('[data-amfm-region-select]');
        if (regionSelect) {
                        var REGION_CONFIG = {
                europe:     { isDomain: 'eu', latitude: 49.0, longitude: 8.0, scale: 1.0 },
                france:     { isDomain: 'fr', reset: true },
                hdf:        { isDomain: 'fr', latitude: 49.85, longitude: 2.82, scale: 2.65 },
                normandie:  { isDomain: 'fr', latitude: 48.95, longitude: -0.07, scale: 2.85 },
                idf:        { isDomain: 'fr', latitude: 48.65, longitude: 2.50, scale: 4.20 },
                grandest:   { isDomain: 'fr', latitude: 48.65, longitude: 5.80, scale: 2.25 },
                bretagne:   { isDomain: 'fr', latitude: 48.00, longitude: -3.08, scale: 2.80 },
                pdl:        { isDomain: 'fr', latitude: 47.30, longitude: -0.85, scale: 2.75 },
                cvl:        { isDomain: 'fr', latitude: 47.45, longitude: 1.60, scale: 2.55 },
                bfc:        { isDomain: 'fr', latitude: 47.10, longitude: 5.00, scale: 2.65 },
                naq:        { isDomain: 'fr', latitude: 44.95, longitude: 0.40, scale: 1.85 },
                ara:        { isDomain: 'fr', latitude: 45.30, longitude: 4.65, scale: 2.25 },
                occitanie:  { isDomain: 'fr', latitude: 43.50, longitude: 2.25, scale: 2.25 },
                paca:       { isDomain: 'fr', latitude: 43.85, longitude: 6.00, scale: 2.85 },
                corse:      { isDomain: 'fr', latitude: 42.10, longitude: 9.05, scale: 4.20 },

                // 🇪🇺 Pays d'Europe (domaine Europe Lambert)
                belgique:   { isDomain: 'eu', latitude: 50.50, longitude: 4.50, scale: 3.60 },
                suisse:     { isDomain: 'eu', latitude: 46.80, longitude: 8.20, scale: 3.80 },
                autriche:   { isDomain: 'eu', latitude: 47.50, longitude: 14.00, scale: 3.20 },
                portugal:   { isDomain: 'eu', latitude: 39.50, longitude: -8.00, scale: 3.00 },
                espagne:    { isDomain: 'eu', latitude: 40.20, longitude: -3.80, scale: 2.40 },
                italie:     { isDomain: 'eu', latitude: 42.50, longitude: 12.50, scale: 2.60 },
                allemagne:  { isDomain: 'eu', latitude: 51.20, longitude: 10.40, scale: 2.40 },
                paysbas:    { isDomain: 'eu', latitude: 52.20, longitude: 5.30, scale: 3.60 },
                uk:         { isDomain: 'eu', latitude: 54.20, longitude: -2.80, scale: 2.80 },
                irlande:    { isDomain: 'eu', latitude: 53.30, longitude: -7.80, scale: 3.40 },
                grece:      { isDomain: 'eu', latitude: 38.50, longitude: 23.00, scale: 2.80 },
                pologne:    { isDomain: 'eu', latitude: 52.00, longitude: 19.50, scale: 2.30 },
                suede:      { isDomain: 'eu', latitude: 59.50, longitude: 16.50, scale: 2.10 },
                norvege:    { isDomain: 'eu', latitude: 61.50, longitude: 9.00, scale: 2.10 },
                finlande:   { isDomain: 'eu', latitude: 63.00, longitude: 26.50, scale: 2.10 },
                danemark:   { isDomain: 'eu', latitude: 56.00, longitude: 10.50, scale: 3.60 },
                islande:    { isDomain: 'eu', latitude: 64.80, longitude: -18.50, scale: 3.20 },
                rep_tcheque:{ isDomain: 'eu', latitude: 49.80, longitude: 15.50, scale: 3.50 },
                hongrie:    { isDomain: 'eu', latitude: 47.15, longitude: 19.50, scale: 3.50 },
                roumanie:   { isDomain: 'eu', latitude: 45.80, longitude: 25.00, scale: 2.80 },
                croatie:    { isDomain: 'eu', latitude: 45.00, longitude: 16.00, scale: 3.20 },

                // 🌍 Maghreb & Méditerranée
                maroc:      { isDomain: 'eu', latitude: 31.80, longitude: -6.50, scale: 2.30 },
                algerie:    { isDomain: 'eu', latitude: 35.50, longitude: 3.50, scale: 2.10 },
                tunisie:    { isDomain: 'eu', latitude: 35.50, longitude: 9.80, scale: 3.20 },
                egypte:     { isDomain: 'eu', latitude: 29.50, longitude: 31.00, scale: 2.20 },
                turquie:    { isDomain: 'eu', latitude: 39.00, longitude: 35.00, scale: 2.20 },
                russie:     { isDomain: 'eu', latitude: 56.00, longitude: 40.00, scale: 1.90 },

                // 🌎 Amérique du Nord
                canada:     { isDomain: 'etats_unis', latitude: 49.00, longitude: -95.00, scale: 1.80 },
                etats_unis: { isDomain: 'etats_unis', reset: true },

                // 🌏 Asie & Eurasie
                japon:      { isDomain: 'pacifique_ouest', latitude: 36.50, longitude: 138.00, scale: 2.60 },
                chine:      { isDomain: 'pacifique_ouest', latitude: 32.00, longitude: 115.00, scale: 1.80 },
                coree:      { isDomain: 'pacifique_ouest', latitude: 36.50, longitude: 128.00, scale: 3.60 },
                inde:       { isDomain: 'ocean_indien_nord', latitude: 22.00, longitude: 78.00, scale: 1.90 },

                // 🌀 Outre-Mer & Bassins cycloniques
                antilles:           { isDomain: 'antilles', reset: true },
                ocean_indien:       { isDomain: 'ocean_indien', reset: true },
                pacifique_ouest:    { isDomain: 'pacifique_ouest', reset: true },
                pacifique_sud:      { isDomain: 'pacifique_sud', reset: true },
                pacifique_est:      { isDomain: 'pacifique_est', reset: true },
                ocean_indien_nord:  { isDomain: 'ocean_indien_nord', reset: true },

                // 🌊 Points chauds Pacifique (Ouragans, Typhons & Cyclones)
                philippines:        { isDomain: 'pacifique_ouest', latitude: 13.50, longitude: 124.00, scale: 2.80 },
                taiwan:             { isDomain: 'pacifique_ouest', latitude: 23.80, longitude: 121.00, scale: 3.80 },
                mexique_pacifique:  { isDomain: 'pacifique_est', latitude: 19.00, longitude: -106.00, scale: 2.50 },
                hawai:              { isDomain: 'pacifique_est', latitude: 20.50, longitude: -157.00, scale: 3.20 },
                nouvelle_caledonie: { isDomain: 'pacifique_sud', latitude: -21.30, longitude: 165.50, scale: 3.20 },
                fidji:              { isDomain: 'pacifique_sud', latitude: -18.00, longitude: 178.00, scale: 3.20 }
            };

            var MODEL_FAMILY = {
                arpege: { eu: 'arpege', fr: 'arpege_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                arpege_france: { eu: 'arpege', fr: 'arpege_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                icon_eu: { eu: 'icon_eu', fr: 'icon_eu_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                icon_eu_france: { eu: 'icon_eu', fr: 'icon_eu_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                gfs: { eu: 'gfs', fr: 'gfs_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                gfs_france: { eu: 'gfs', fr: 'gfs_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                gfs_antilles: { eu: 'gfs', fr: 'gfs_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                gfs_etats_unis: { eu: 'gfs', fr: 'gfs_france', ant: 'gfs_antilles', usa: 'gfs_etats_unis' },
                ifs: { eu: 'ifs', fr: 'ifs_france', ant: 'ifs_antilles', usa: 'ifs_etats_unis' },
                ifs_france: { eu: 'ifs', fr: 'ifs_france', ant: 'ifs_antilles', usa: 'ifs_etats_unis' },
                ifs_antilles: { eu: 'ifs', fr: 'ifs_france', ant: 'ifs_antilles', usa: 'ifs_etats_unis' },
                ifs_etats_unis: { eu: 'ifs', fr: 'ifs_france', ant: 'ifs_antilles', usa: 'ifs_etats_unis' },
                aifs: { eu: 'aifs', fr: 'aifs_france', ant: 'aifs_antilles', usa: 'aifs_etats_unis' },
                aifs_france: { eu: 'aifs', fr: 'aifs_france', ant: 'aifs_antilles', usa: 'aifs_etats_unis' },
                aifs_antilles: { eu: 'aifs', fr: 'aifs_france', ant: 'aifs_antilles', usa: 'aifs_etats_unis' },
                aifs_etats_unis: { eu: 'aifs', fr: 'aifs_france', ant: 'aifs_antilles', usa: 'aifs_etats_unis' }
            };

                        regionSelect.addEventListener('change', function (e) {
                var val = e.target.value || 'france';
                var cfg = REGION_CONFIG[val] || { isDomain: 'fr', reset: true };

                // Détermination du modèle cible
                var family = 'gfs';
                if (currentModel && currentModel.indexOf('aifs') !== -1) family = 'aifs';
                else if (currentModel && currentModel.indexOf('ifs') !== -1) family = 'ifs';
                else if (currentModel && currentModel.indexOf('arpege') !== -1) family = 'arpege';
                else if (currentModel && currentModel.indexOf('icon') !== -1) family = 'icon_eu';

                var targetModel = 'gfs';
                if (cfg.isDomain === 'fr') {
                    targetModel = (family === 'aifs') ? 'aifs_france' : ((family === 'ifs') ? 'ifs_france' : ((family === 'arpege') ? 'arpege_france' : 'gfs_france'));
                } else if (cfg.isDomain === 'eu') {
                    targetModel = (family === 'aifs') ? 'aifs' : ((family === 'ifs') ? 'ifs' : ((family === 'arpege') ? 'arpege' : 'gfs'));
                } else {
                    targetModel = (family === 'aifs' ? 'aifs_' : (family === 'ifs' ? 'ifs_' : 'gfs_')) + cfg.isDomain;
                }

                if (cfg.reset) {
                    transform = { scale: 1, x: 0, y: 0 };
                    if (currentModel !== targetModel) {
                        switchModel(targetModel);
                    } else {
                        resetView();
                    }
                } else {
                    var focus = {
                        latitude: cfg.latitude,
                        longitude: cfg.longitude,
                        scale: cfg.scale || 2.5
                    };
                    if (currentModel !== targetModel) {
                        pendingFocus = focus;
                        switchModel(targetModel);
                    } else {
                        focusLocation(focus);
                    }
                }
                updateUrl();
            });

        }

        // Raccordement direct et robuste des menus déroulants
        var layerSelect = document.getElementById('direct-layer-select');
        if (layerSelect) {
            layerSelect.addEventListener('change', function(e) {
                setLayer(e.target.value);
            });
        }

        var z500StyleSelect = document.getElementById('z500-style');
        if (z500StyleSelect) {
            z500StyleSelect.addEventListener('change', function (e) {
                setLayer(e.target.value);
            });
        }

        function syncDirectLayerSelect() {
            var dSel = document.getElementById('direct-layer-select');
            if (!dSel || !manifest || !manifest.layers) return;
            var opts = dSel.querySelectorAll('option');
            for (var oi = 0; oi < opts.length; oi++) {
                var val = opts[oi].value;
                var isPeriodVal = (val.indexOf('_periode') !== -1);
                var available = !!manifest.layers[val] || isPeriodVal;
                opts[oi].hidden = !available;
                opts[oi].style.display = available ? '' : 'none';
            }
            var grps = dSel.querySelectorAll('optgroup');
            for (var gi = 0; gi < grps.length; gi++) {
                var visibleOpts = grps[gi].querySelectorAll('option:not([hidden])');
                grps[gi].hidden = (visibleOpts.length === 0);
                grps[gi].style.display = (visibleOpts.length === 0) ? 'none' : '';
            }
            if (dSel.value && !manifest.layers[dSel.value] && dSel.value.indexOf('_periode') === -1) {
                dSel.value = currentLayer;
            }
        }

        var switchToken = 0; // ponytail: guard anti-double-switch — pas de AbortController pour IE11
        var pendingStepLead = null;

        function switchModel(modelKey) {
            var token = ++switchToken; // invalide tout fetch précédent
            var modelMap = {
                meteo_climat_pro_france: { path: 'output/meteo_climat_pro_france', name: 'Modèle Météo-Climat Pro France & Régions', badge: 'HD Multi' },
                meteo_climat_pro: { path: 'output/meteo_climat_pro', name: 'Modèle Météo-Climat Pro Europe', badge: 'Consensus' },
                consensus: { path: 'output/meteo_climat_pro', name: 'Modèle Météo-Climat Pro Europe', badge: 'Consensus' },
                consensus_france: { path: 'output/meteo_climat_pro_france', name: 'Modèle Météo-Climat Pro France & Régions', badge: 'HD Multi' },
                probabilites: { path: 'output/probabilites', name: 'PROBABILITÉS Europe', badge: '24h' },
                probabilites_france: { path: 'output/probabilites_france', name: 'PROBABILITÉS France', badge: '24h' },
                gfs: { path: 'output/gfs', name: 'GFS Europe', badge: '0,25°' },
                gfs_france: { path: 'output/gfs_france', name: 'GFS France', badge: '0,25°' },
                gfs_antilles: { path: 'output/gfs_antilles', name: 'GFS Arc Antillais', badge: '0,25°' },
                gfs_etats_unis: { path: 'output/gfs_etats_unis', name: 'GFS États-Unis', badge: '0,25°' },
                arpege: { path: 'output/arpege', name: 'ARPEGE Europe', badge: '0,25°' },
                arpege_france: { path: 'output/arpege_france', name: 'ARPEGE France', badge: '0,1°' },
                icon_eu: { path: 'output/icon_eu', name: 'ICON-EU Europe', badge: '7 km' },
                icon_eu_france: { path: 'output/icon_eu_france', name: 'ICON-EU France', badge: '7 km' },
                ifs: { path: 'output/ifs', name: 'ECMWF IFS Europe', badge: '0,25°' },
                ifs_france: { path: 'output/ifs_france', name: 'ECMWF IFS France', badge: '0,25°' },
                ifs_antilles: { path: 'output/ifs_antilles', name: 'ECMWF IFS Arc Antillais', badge: '0,25°' },
                ifs_etats_unis: { path: 'output/ifs_etats_unis', name: 'ECMWF IFS États-Unis', badge: '0,25°' },
                ifs_ocean_indien: { path: 'output/ifs_ocean_indien', name: 'ECMWF IFS Océan Indien Sud-Ouest', badge: '0,25°' },
                ifs_pacifique_ouest: { path: 'output/ifs_pacifique_ouest', name: 'ECMWF IFS Pacifique Ouest / Typhons', badge: '0,25°' },
                ifs_pacifique_sud: { path: 'output/ifs_pacifique_sud', name: 'ECMWF IFS Pacifique Sud & Océanie', badge: '0,25°' },
                ifs_pacifique_est: { path: 'output/ifs_pacifique_est', name: 'ECMWF IFS Pacifique Est & Hawaï', badge: '0,25°' },
                ifs_ocean_indien_nord: { path: 'output/ifs_ocean_indien_nord', name: 'ECMWF IFS Bengale & Mer d\'Arabie', badge: '0,25°' },
                aifs: { path: 'output/aifs', name: 'ECMWF AIFS Europe', badge: '0,25°' },
                aifs_france: { path: 'output/aifs_france', name: 'ECMWF AIFS France', badge: '0,25°' },
                aifs_antilles: { path: 'output/aifs_antilles', name: 'ECMWF AIFS Arc Antillais', badge: '0,25°' },
                aifs_etats_unis: { path: 'output/aifs_etats_unis', name: 'ECMWF AIFS États-Unis', badge: '0,25°' },
                gfs_ocean_indien: { path: 'output/gfs_ocean_indien', name: 'GFS Océan Indien Sud-Ouest', badge: '0,25°' },
                aifs_ocean_indien: { path: 'output/aifs_ocean_indien', name: 'AIFS Océan Indien Sud-Ouest', badge: '0,25°' },
                gfs_pacifique_ouest: { path: 'output/gfs_pacifique_ouest', name: 'GFS Pacifique Ouest / Typhons', badge: '0,25°' },
                aifs_pacifique_ouest: { path: 'output/aifs_pacifique_ouest', name: 'AIFS Pacifique Ouest / Typhons', badge: '0,25°' },
                gfs_pacifique_sud: { path: 'output/gfs_pacifique_sud', name: 'GFS Pacifique Sud & Océanie', badge: '0,25°' },
                aifs_pacifique_sud: { path: 'output/aifs_pacifique_sud', name: 'AIFS Pacifique Sud & Océanie', badge: '0,25°' },
                gfs_pacifique_est: { path: 'output/gfs_pacifique_est', name: 'GFS Pacifique Est & Hawaï', badge: '0,25°' },
                aifs_pacifique_est: { path: 'output/aifs_pacifique_est', name: 'AIFS Pacifique Est & Hawaï', badge: '0,25°' },
                gfs_ocean_indien_nord: { path: 'output/gfs_ocean_indien_nord', name: 'GFS Bengale & Mer d\'Arabie', badge: '0,25°' },
                aifs_ocean_indien_nord: { path: 'output/aifs_ocean_indien_nord', name: 'AIFS Bengale & Mer d\'Arabie', badge: '0,25°' }
            };
            var target = modelMap[modelKey] || modelMap.gfs;
            var prevBaseUrl = baseUrl;
            baseUrl = target.path;
            app.dataset.baseUrl = target.path;
            app.dataset.model = modelKey;

            var titleSpan = document.querySelector('.amfm-title-text');
            if (titleSpan) {
                titleSpan.textContent = target.name;
            }
            var badge = document.querySelector('.amfm-badge');
            if (badge) {
                badge.textContent = target.badge;
            }

            if (loading) loading.hidden = false;
            fetchJson(baseUrl + '/maps/index.json')
                .then(function(payload) {
                    // Un switch plus récent a été lancé entre-temps → ignorer
                    if (token !== switchToken) return;

                    if (!payload || !payload.layers || !Array.isArray(payload.steps)) {
                        throw new Error('manifeste invalide');
                    }
                    manifest = payload;
                    applyPaletteStops();
                    currentStep = 0;
                    if (payload.overlay && typeof loadVectorOverlay === 'function') {
                        loadVectorOverlay(payload.overlay);
                    }
                    if (typeof loadPlaces === 'function') {
                        loadPlaces();
                    }
                    if (payload.fond) {
                        fondImageElement = new Image();
                        fondImageElement.crossOrigin = 'anonymous';
                        fondImageElement.src = versioned(payload.fond);
                        if (webgl) {
                            var fImg = new Image();
                            fImg.crossOrigin = 'anonymous';
                            fImg.src = versioned(payload.fond);
                            fImg.onload = function () {
                                if (!webgl) return;
                                var gl = webgl.gl;
                                gl.activeTexture(gl.TEXTURE2);
                                gl.bindTexture(gl.TEXTURE_2D, webgl.fondTexture);
                                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fImg);
                                webgl.fondReady = true;
                                scheduleRender();
                            };
                        }
                    }
                    if (payload.mask) {
                        franceMaskImage = new Image();
                        franceMaskImage.crossOrigin = 'anonymous';
                        franceMaskImage.src = versioned(payload.mask);
                        franceMaskImage.onload = function () {
                            alphaMaskCanvas = null;
                            if (maskSamplerContext) {
                                try {
                                    var mNatH = isWorldDomain(modelKey) ? 1320 : 1640;
                                    maskSamplerCanvas.height = mNatH;
                                    maskSamplerContext.drawImage(franceMaskImage, 0, 0, 2200, mNatH);
                                    maskSamplerReady = true;
                                } catch (e) {}
                            }
                            if (webgl) {
                                var gl = webgl.gl;
                                gl.activeTexture(gl.TEXTURE1);
                                gl.bindTexture(gl.TEXTURE_2D, webgl.maskTexture);
                                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, franceMaskImage);
                                webgl.maskReady = true;
                            }
                            scheduleRender();
                        };
                    }
                    var isFranceOnly = (modelKey.indexOf('_france') !== -1);
                    var isArpegeEu = (modelKey === 'arpege');
                    syncDirectLayerSelect();
                    populatePeriodDaySelects();
                    if (isPeriodMode) {
                        computeAndDisplayPeriodComposite();
                    }
                    if (isArpegeEu && (currentLayer === 'temperature' || currentLayer === 'temperature_ressentie' || currentLayer === 'point_rosee' || currentLayer === 'humidex' || currentLayer === 'temperature_min_24h' || currentLayer === 'temperature_max_24h')) {
                        currentLayer = 'geopotentiel_500';
                        var dSel = document.getElementById('direct-layer-select');
                        if (dSel) dSel.value = 'geopotentiel_500';
                    }
                    var regSel = document.getElementById('select-region');
                    if (regSel) {
                        var grpFr = regSel.querySelector('#optgroup-fr');
                        var grpEu = regSel.querySelector('#optgroup-eu');
                        var grpWorld = regSel.querySelector('#optgroup-world');
                        if (grpFr) { grpFr.hidden = !isFranceOnly; grpFr.style.display = isFranceOnly ? '' : 'none'; }
                        if (grpEu) { grpEu.hidden = isFranceOnly; grpEu.style.display = isFranceOnly ? 'none' : ''; }
                        if (grpWorld) { grpWorld.hidden = isFranceOnly; grpWorld.style.display = isFranceOnly ? 'none' : ''; }
                        // Filtrage intelligent : montrer uniquement les options pertinentes
                        var allOpts = regSel.querySelectorAll('option');
                        for (var oi = 0; oi < allOpts.length; oi++) {
                            var opt = allOpts[oi];
                            if (isFranceOnly) {
                                opt.hidden = opt.classList.contains('opt-eu') || opt.classList.contains('opt-world');
                            } else {
                                opt.hidden = opt.classList.contains('opt-fr');
                            }
                        }
                        // Basculer sur une valeur visible si la valeur actuelle est masquée
                        var curOpt = regSel.querySelector('option[value="' + regSel.value + '"]');
                        if (!curOpt || curOpt.hidden) {
                            regSel.value = isFranceOnly ? 'hdf' : 'europe';
                        }
                    }

                    if (pendingLayer && manifest.layers && manifest.layers[pendingLayer]) {
                        currentLayer = pendingLayer;
                        pendingLayer = null;
                        if (dSel) dSel.value = currentLayer;
                    } else if (!manifest.layers[currentLayer]) {
                        currentLayer = manifest.layers['geopotentiel_500'] ? 'geopotentiel_500' : (Object.keys(manifest.layers)[0] || 'temperature');
                        if (dSel) dSel.value = currentLayer;
                    }
                    if (typeof buildLayerMenu === 'function') buildLayerMenu();
                    buildLegend();
                    updateZ500StyleToggle();
                    currentModel = modelKey;
                    var modelSel2 = document.getElementById('select-model');
                    if (modelSel2) modelSel2.value = modelKey;
                    if (regSel) {
                        var worldKeys = ['antilles', 'etats_unis', 'pacifique_est', 'pacifique_ouest', 'pacifique_sud', 'ocean_indien_nord', 'ocean_indien'];
                        for (var wi = 0; wi < worldKeys.length; wi++) {
                            if (modelKey.indexOf('_' + worldKeys[wi]) !== -1) {
                                regSel.value = worldKeys[wi];
                                break;
                            }
                        }
                    }
                    var stepIdx = 0;
                    var steps = availableSteps();
                    if (pendingStepLead !== null && pendingStepLead !== undefined && steps && steps.length > 0) {
                        var bestDiff = 999999;
                        for (var si = 0; si < steps.length; si++) {
                            var sDiff = Math.abs((steps[si].lead_hour || 0) - pendingStepLead);
                            if (sDiff < bestDiff) {
                                bestDiff = sDiff;
                                stepIdx = si;
                            }
                        }
                        pendingStepLead = null;
                    }
                    renderStep(stepIdx);
                    updateUrl();
                    if (loading) loading.hidden = true;

                    if (pendingFocus && typeof focusLocation === 'function') {
                        focusLocation(pendingFocus);
                        pendingFocus = null;
                    } else if (regSel) {
                        var curVal = regSel.value;
                        var rcfg = REGION_CONFIG[curVal];
                        if (rcfg && rcfg.isFrance === isFranceOnly && typeof focusLocation === 'function') {
                            if (rcfg.reset) {
                                resetView();
                            } else if (rcfg.latitude !== undefined) {
                                focusLocation({ latitude: rcfg.latitude, longitude: rcfg.longitude, scale: rcfg.scale });
                            }
                        } else {
                            resetView();
                        }
                    }
                })
                .catch(function(err) {
                    if (loading) loading.hidden = true;
                    if (token !== switchToken) return;
                    console.error('[switchModel] Erreur chargement manifeste', target.path, err);
                    if (modelKey.indexOf('ifs_') === 0) {
                        var gfsFallback = 'gfs_' + modelKey.substring(4);
                        console.warn('[switchModel] Modèle IFS non disponible, bascule sur', gfsFallback);
                        showError('Modèle ' + target.name + ' en cours de génération — bascule sur GFS.');
                        window.setTimeout(function() { clearError(); }, 4000);
                        switchModel(gfsFallback);
                        return;
                    }
                    if (modelKey.indexOf('aifs_') === 0) {
                        var gfsFallback = 'gfs_' + modelKey.substring(5);
                        console.warn('[switchModel] Modèle AIFS non disponible, bascule sur', gfsFallback);
                        showError('Modèle ' + target.name + ' en cours de génération — bascule sur GFS.');
                        window.setTimeout(function() { clearError(); }, 4000);
                        switchModel(gfsFallback);
                        return;
                    }
                    showError('Modèle ' + target.name + ' non disponible — affichage GFS Europe.');
                    window.setTimeout(function() { clearError(); }, 4000);
                    if (modelKey !== 'gfs') {
                        var modelSel = document.getElementById('select-model');
                        if (modelSel) modelSel.value = 'gfs';
                        var regSel = document.getElementById('select-region');
                        if (regSel) regSel.value = 'europe';
                        switchModel('gfs');
                    }
                });
        }

        var modelSelect = document.getElementById('select-model');
        if (modelSelect) {
            modelSelect.addEventListener('change', function(e) {
                var nextModel = e.target.value;
                var isNextWorld = isWorldDomain(nextModel);
                var isCurrentWorld = isWorldDomain(currentModel);
                var isNextFrance = (nextModel.indexOf('_france') !== -1);
                var isCurrentFrance = (currentModel.indexOf('_france') !== -1);
                var regSel = document.getElementById('select-region');

                if (isNextWorld) {
                    pendingFocus = null;
                    transform = { scale: 1, x: 0, y: 0 };
                    if (regSel) {
                        var worldKeys = ['antilles', 'etats_unis', 'pacifique_est', 'pacifique_ouest', 'pacifique_sud', 'ocean_indien_nord', 'ocean_indien'];
                        for (var wi = 0; wi < worldKeys.length; wi++) {
                            if (nextModel.indexOf('_' + worldKeys[wi]) !== -1) {
                                regSel.value = worldKeys[wi];
                                break;
                            }
                        }
                    }
                } else if (isCurrentWorld || (isNextFrance !== isCurrentFrance)) {
                    // Bascule de domaine (Monde / France / Europe) : reset immédiat et complet du cadrage
                    pendingFocus = null;
                    transform = { scale: 1, x: 0, y: 0 };
                    if (regSel) {
                        regSel.value = isNextFrance ? 'france' : 'europe';
                    }
                } else {
                    // Même domaine : on conserve la région active si elle est zoomée
                    var activeRegion = regSel ? regSel.value : '';
                    if (activeRegion && activeRegion !== 'france' && activeRegion !== 'europe') {
                        var cfg = REGION_CONFIG[activeRegion];
                        if (cfg && !cfg.reset && cfg.latitude !== undefined) {
                            pendingFocus = {
                                latitude: cfg.latitude,
                                longitude: cfg.longitude,
                                scale: cfg.scale
                            };
                        }
                    }
                }
                switchModel(nextModel);
            });
        }

        // ponytail: duplicate regionSelect removed (handled above via focusOnPoint)
        var pendingLayer = null;

        function setLayer(layer) {
            if (layer && layer.indexOf('_periode') !== -1) {
                activatePeriodMode(layer);
                return;
            }
            if (isPeriodMode) {
                deactivatePeriodMode();
            }
            if (!manifest || !manifest.layers[layer]) {
                if (layer === 'vagues' || layer === 'periode_vagues') {
                    // Les vagues sont issues du couplage mondial GFS Wave (NWW3) :
                    // Basculer automatiquement sur GFS France ou GFS Europe
                    var targetModel = (currentModel.indexOf('_france') !== -1) ? 'gfs_france' : 'gfs';
                    if (currentModel !== targetModel) {
                        pendingLayer = layer;
                        var modelSel = document.getElementById('select-model');
                        if (modelSel) modelSel.value = targetModel;
                        switchModel(targetModel);
                        return;
                    }
                }
                return;
            }
            currentLayer = layer;
            var dSel = document.getElementById('direct-layer-select');
            var baseKey = (layer.indexOf('_meteociel') !== -1) ? 'geopotentiel_500' : layer;
            if (dSel && dSel.value !== baseKey) {
                dSel.value = baseKey;
            }
            refreshLayerMenu();
            buildLegend();
            updateZ500StyleToggle();
            var steps = availableSteps();
            currentStep = clamp(currentStep, 0, Math.max(0, steps.length - 1));
            renderStep(currentStep);
        }

        // ── Sélecteur de style des contours Z500 (Dense / Météociel) ──────────
        function updateZ500StyleToggle() {
            var toggle = document.getElementById('z500-style');
            if (!toggle) {
                return;
            }
            var isZ500 = (currentLayer === 'geopotentiel_500' || currentLayer === 'geopotentiel_500_meteociel');
            var hasVariant = !!(manifest && manifest.layers && manifest.layers['geopotentiel_500_meteociel']);
            toggle.style.display = (isZ500 && hasVariant) ? '' : 'none';
            if (isZ500 && toggle.value !== currentLayer) {
                toggle.value = currentLayer;
            }
        }

        // ── État dans l'URL (style meteo-npdc.fr) ─────────────────────────────
        function updateUrl() {
            if (isInitializing) {
                return;
            }
            if (!window.history || !window.history.replaceState) {
                return;
            }
            var params = new URLSearchParams(window.location.search);
            params.set('model', currentModel);
            params.set('parametre', currentLayer);
            var regSel = document.getElementById('select-region');
            if (regSel) params.set('region', regSel.value);
            params.set('heure', String(currentStep));
            var steps = availableSteps();
            if (steps && steps[currentStep] && steps[currentStep].lead_hour !== undefined) {
                params.set('lead', String(steps[currentStep].lead_hour));
            }
            window.history.replaceState(null, '', window.location.pathname + '?' + params.toString());
        }

        function applyUrlParams() {
            var params = urlInitParams;
            var p = params.get('parametre') || params.get('layer');
            if (p && manifest && manifest.layers[p]) {
                currentLayer = p;
                var dSel = document.getElementById('direct-layer-select');
                var baseKey = (p.indexOf('_meteociel') !== -1) ? 'geopotentiel_500' : p;
                if (dSel && dSel.value !== baseKey) {
                    dSel.value = baseKey;
                }
                if (typeof refreshLayerMenu === 'function') refreshLayerMenu();
                buildLegend();
                updateZ500StyleToggle();
            }
            var reg = params.get('region');
            var regSel = document.getElementById('select-region');
            if (reg) {
                if (regSel && regSel.querySelector('option[value="' + reg + '"]')) {
                    regSel.value = reg;
                    var rcfg = REGION_CONFIG[reg];
                    if (rcfg && typeof focusLocation === 'function') {
                        if (rcfg.reset) {
                            resetView();
                        } else if (rcfg.latitude !== undefined) {
                            focusLocation({ latitude: rcfg.latitude, longitude: rcfg.longitude, scale: rcfg.scale });
                        }
                    }
                }
            } else if (regSel) {
                var isFrMod = (currentModel.indexOf('_france') !== -1);
                var defaultReg = isFrMod ? 'hdf' : 'europe';
                var worldKeys = ['antilles', 'etats_unis', 'pacifique_est', 'pacifique_ouest', 'pacifique_sud', 'ocean_indien_nord', 'ocean_indien'];
                for (var wi = 0; wi < worldKeys.length; wi++) {
                    if (currentModel.indexOf('_' + worldKeys[wi]) !== -1) {
                        defaultReg = worldKeys[wi];
                        break;
                    }
                }
                if (regSel.querySelector('option[value="' + defaultReg + '"]')) {
                    regSel.value = defaultReg;
                }
            }
            var targetLead = params.get('lead') || params.get('lead_hour');
            var targetHeure = params.get('heure');
            var steps = availableSteps();
            if (targetLead !== null && steps && steps.length > 0) {
                var leadVal = parseInt(targetLead, 10);
                if (!isNaN(leadVal)) {
                    var bestIdx = 0;
                    var bestDiff = 999999;
                    for (var si = 0; si < steps.length; si++) {
                        var diff = Math.abs((steps[si].lead_hour || 0) - leadVal);
                        if (diff < bestDiff) {
                            bestDiff = diff;
                            bestIdx = si;
                        }
                    }
                    currentStep = bestIdx;
                }
            } else if (targetHeure !== null && steps && steps.length > 0) {
                var heure = parseInt(targetHeure, 10);
                if (!isNaN(heure) && heure >= 0 && heure < steps.length) {
                    currentStep = heure;
                }
            }
        }

        function stopAnimation() {
            if (timer !== null) {
                window.clearInterval(timer);
                timer = null;
            }
            playButton.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>';
            playButton.setAttribute('aria-label', 'Lancer l’animation');
            playButton.title = 'Lancer l’animation';
            playButton.classList.remove('is-playing');
        }

        function toggleAnimation() {
            if (timer !== null) {
                stopAnimation();
                return;
            }
            var steps = availableSteps();
            if (steps.length < 2) {
                return;
            }
            playButton.innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>';
            playButton.setAttribute('aria-label', 'Arrêter l’animation');
            playButton.title = 'Arrêter l’animation';
            playButton.classList.add('is-playing');
            timer = window.setInterval(function () {
                var next = currentStep + 1;
                if (next >= availableSteps().length) {
                    next = 0;
                }
                renderStep(next);
            }, 1050);
        }

        function resizeCanvas(canvas, width, height, pixelRatio) {
            if (!canvas) {
                return false;
            }
            var canvasWidth = Math.max(1, Math.round(width * pixelRatio));
            var canvasHeight = Math.max(1, Math.round(height * pixelRatio));
            if (canvas.width === canvasWidth && canvas.height === canvasHeight) {
                return false;
            }
            canvas.width = canvasWidth;
            canvas.height = canvasHeight;
            return true;
        }

        function compileShader(gl, type, source) {
            var shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        }

        function initialiseWebgl() {
            if (!weatherCanvas) {
                return null;
            }
            var gl = weatherCanvas.getContext('webgl', {
                alpha: false,
                antialias: false,
                depth: false,
                preserveDrawingBuffer: false
            });
            if (!gl) {
                return null;
            }
            var vertexShader = compileShader(gl, gl.VERTEX_SHADER,
                'attribute vec2 aPosition;\n' +
                'attribute vec2 aUv;\n' +
                'varying vec2 vUv;\n' +
                'void main(){vUv=aUv;gl_Position=vec4(aPosition,0.0,1.0);}'
            );
            var fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER,
                'precision mediump float;\n' +
                'varying vec2 vUv;\n' +
                'uniform sampler2D uWeather;\n' +
                'uniform sampler2D uMask;\n' +
                'uniform sampler2D uFond;\n' +
                'uniform vec2 uViewport;\n' +
                'uniform vec4 uRect;\n' +
                'uniform float uHasWeather;\n' +
                'uniform float uHasMask;\n' +
                'uniform float uHasFond;\n' +
                'uniform float uMaskSea;\n' +
                'void main(){\n' +
                ' vec3 frame=vec3(0.02745,0.04314,0.07843);\n' +
                ' if(uRect.z<=0.0||uRect.w<=0.0){gl_FragColor=vec4(frame,1.0);return;}\n' +
                ' vec2 uv=(vUv*uViewport-uRect.xy)/uRect.zw;\n' +
                ' if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0){\n' +
                '  gl_FragColor=vec4(frame,1.0);return;\n' +
                ' }\n' +
                ' vec3 base=frame;\n' +
                ' float land=1.0;\n' +
                ' if(uHasMask>0.5){\n' +
                '  land=texture2D(uMask,uv).r;\n' +
                ' }\n' +
                ' vec3 seaBlue=vec3(0.11,0.26,0.50);\n' +
                ' if(uHasFond>0.5){\n' +
                '  vec3 fondColor=texture2D(uFond,uv).rgb;\n' +
                '  base=mix(seaBlue,fondColor,smoothstep(0.02,0.4,land));\n' +
                ' } else if(uHasMask>0.5){\n' +
                '  base=mix(seaBlue,vec3(0.76,0.78,0.81),smoothstep(0.02,0.4,land));\n' +
                ' }\n' +
                ' if(uHasWeather<0.5){\n' +
                '  gl_FragColor=vec4(base,1.0);return;\n' +
                ' }\n' +
                ' vec4 weather=texture2D(uWeather,uv);\n' +
                ' float alpha=weather.a;\n' +
                ' if(uMaskSea>0.5){\n' +
                '  alpha=alpha*smoothstep(0.02,0.4,land);\n' +
                ' }\n' +
                ' gl_FragColor=vec4(mix(base,weather.rgb,alpha),1.0);\n' +
                '}'
            );
            if (!vertexShader || !fragmentShader) {
                return null;
            }
            var program = gl.createProgram();
            gl.attachShader(program, vertexShader);
            gl.attachShader(program, fragmentShader);
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
                return null;
            }
            gl.useProgram(program);

            var positionBuffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array([
                    -1, -1,
                     1, -1,
                    -1,  1,
                     1,  1
                ]),
                gl.STATIC_DRAW
            );

            var uvBuffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array([
                    0, 1,
                    1, 1,
                    0, 0,
                    1, 0
                ]),
                gl.STATIC_DRAW
            );

            var position = gl.getAttribLocation(program, 'aPosition');
            var uv = gl.getAttribLocation(program, 'aUv');
            gl.enableVertexAttribArray(position);
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(uv);
            gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
            gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);

            var texture = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.uniform1i(gl.getUniformLocation(program, 'uWeather'), 0);

            var maskTexture = gl.createTexture();
            var maskImage = new Image();
            maskImage.crossOrigin = 'anonymous';
            maskImage.src = resolvePath((manifest && manifest.mask) ? manifest.mask : 'maps/mask_france.png');
            maskImage.onload = function() {
                gl.activeTexture(gl.TEXTURE1);
                gl.bindTexture(gl.TEXTURE_2D, maskTexture);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskImage);
                webgl.maskReady = true;
                scheduleRender();
            };

            var fondTexture = gl.createTexture();
            var fondImage = new Image();
            fondImage.crossOrigin = 'anonymous';
            fondImage.src = resolvePath((manifest && manifest.fond) ? manifest.fond : 'maps/fond.webp');
            fondImage.onload = function() {
                gl.activeTexture(gl.TEXTURE2);
                gl.bindTexture(gl.TEXTURE_2D, fondTexture);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fondImage);
                webgl.fondReady = true;
                scheduleRender();
            };

            return {
                gl: gl,
                program: program,
                texture: texture,
                maskTexture: maskTexture,
                fondTexture: fondTexture,
                viewportSize: gl.getUniformLocation(program, 'uViewport'),
                mapRect: gl.getUniformLocation(program, 'uRect'),
                hasWeather: gl.getUniformLocation(program, 'uHasWeather'),
                maskSampler: gl.getUniformLocation(program, 'uMask'),
                useMask: gl.getUniformLocation(program, 'uHasMask'),
                fondSampler: gl.getUniformLocation(program, 'uFond'),
                useFond: gl.getUniformLocation(program, 'uHasFond'),
                maskSea: gl.getUniformLocation(program, 'uMaskSea'),
                ready: false,
                maskReady: false,
                fondReady: false
            };
        }

        function uploadWeatherImage(source) {
            currentWeatherImage = source;
            if (!webgl || webgl.gl.isContextLost()) {
                scheduleRender();
                return;
            }
            var gl = webgl.gl;
            try {
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, webgl.texture);
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                gl.texImage2D(
                    gl.TEXTURE_2D,
                    0,
                    gl.RGBA,
                    gl.RGBA,
                    gl.UNSIGNED_BYTE,
                    source
                );
                webgl.ready = true;
            } catch (err) {
                console.warn('[uploadWeatherImage] WebGL upload fallback:', err);
                webgl.ready = false;
            }
            scheduleRender();
        }

        function drawWeather(width, height, pixelRatio) {
            if (!weatherCanvas) {
                return;
            }
            resizeCanvas(weatherCanvas, width, height, pixelRatio);
            if (webgl && !webgl.gl.isContextLost()) {
                var gl = webgl.gl;
                gl.viewport(0, 0, weatherCanvas.width, weatherCanvas.height);
                gl.useProgram(webgl.program);
                var mapRect = computeMapRect(width, height);
                gl.uniform2f(webgl.viewportSize, width, height);
                gl.uniform4f(webgl.mapRect, mapRect.x, mapRect.y, mapRect.w, mapRect.h);
                gl.uniform1f(webgl.hasWeather, webgl.ready ? 1 : 0);

                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, webgl.texture);
                gl.uniform1i(gl.getUniformLocation(webgl.program, 'uWeather'), 0);

                gl.activeTexture(gl.TEXTURE1);
                gl.bindTexture(gl.TEXTURE_2D, webgl.maskTexture);
                gl.uniform1i(webgl.maskSampler, 1);
                gl.uniform1f(webgl.useMask, webgl.maskReady ? 1 : 0);

                gl.activeTexture(gl.TEXTURE2);
                gl.bindTexture(gl.TEXTURE_2D, webgl.fondTexture);
                gl.uniform1i(webgl.fondSampler, 2);
                gl.uniform1f(webgl.useFond, webgl.fondReady ? 1 : 0);

                var shouldMaskSea = (seaMode === 'land' && shouldLayerMaskSea(currentLayer) && webgl.maskReady);
                gl.uniform1f(webgl.maskSea, shouldMaskSea ? 1 : 0);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                return;
            }
            if (!fallbackContext) {
                fallbackContext = weatherCanvas.getContext('2d');
            }
            if (!fallbackContext) {
                return;
            }
            fallbackContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            fallbackContext.fillStyle = '#0b1220';
            fallbackContext.fillRect(0, 0, width, height);
            if (!currentWeatherImage) {
                return;
            }
            // Projection UNIQUE (computeMapRect) — mêmes coordonnées que le
            // WebGL, les vecteurs, les labels et les probes.
            var mapRect = computeMapRect(width, height);
            var mrx = mapRect.x;
            var mry = mapRect.y;
            var mrw = mapRect.w;
            var mrh = mapRect.h;
            fallbackContext.imageSmoothingEnabled = true;
            fallbackContext.imageSmoothingQuality = 'high';
            var shouldMaskSea = (seaMode === 'land' && shouldLayerMaskSea(currentLayer));
            if (shouldMaskSea) {
                fallbackContext.fillStyle = '#1c4280';
                fallbackContext.fillRect(mrx, mry, mrw, mrh);
                if (fondImageElement && fondImageElement.complete && fondImageElement.naturalWidth) {
                    var aMask = getAlphaMaskCanvas();
                    if (aMask) {
                        var fCan = document.createElement('canvas');
                        fCan.width = width;
                        fCan.height = height;
                        var fCtx = fCan.getContext('2d');
                        fCtx.drawImage(fondImageElement, mrx, mry, mrw, mrh);
                        fCtx.save();
                        fCtx.globalCompositeOperation = 'destination-in';
                        fCtx.drawImage(aMask, mrx, mry, mrw, mrh);
                        fCtx.restore();
                        fallbackContext.drawImage(fCan, 0, 0);
                    } else {
                        fallbackContext.drawImage(fondImageElement, mrx, mry, mrw, mrh);
                    }
                }
            } else {
                if (fondImageElement && fondImageElement.complete && fondImageElement.naturalWidth) {
                    fallbackContext.drawImage(fondImageElement, mrx, mry, mrw, mrh);
                } else {
                    fallbackContext.fillStyle = '#a5a6b0';
                    fallbackContext.fillRect(mrx, mry, mrw, mrh);
                }
            }
            // Dalle météo : maillage AROME alpha-composité sur le fond
            var weatherLayer = document.createElement('canvas');
            weatherLayer.width = width;
            weatherLayer.height = height;
            var weatherLayerCtx = weatherLayer.getContext('2d');
            weatherLayerCtx.drawImage(currentWeatherImage, mrx, mry, mrw, mrh);
            if (shouldMaskSea) {
                var aMask = getAlphaMaskCanvas();
                if (aMask) {
                    weatherLayerCtx.save();
                    weatherLayerCtx.globalCompositeOperation = 'destination-in';
                    weatherLayerCtx.drawImage(aMask, mrx, mry, mrw, mrh);
                    weatherLayerCtx.restore();
                }
            }
            fallbackContext.drawImage(weatherLayer, 0, 0);
        }

        function loadVectorOverlay(path) {
            if (!path || !vectorContext || typeof window.Path2D !== 'function') {
                return Promise.resolve();
            }
            return fetchText(versioned(path)).then(function (source) {
                var documentSvg = new DOMParser().parseFromString(
                    source,
                    'image/svg+xml'
                );
                var svg = documentSvg.documentElement;
                var viewBox = String(svg.getAttribute('viewBox') || '')
                    .trim().split(/\s+/).map(Number);
                if (viewBox.length !== 4 || !viewBox[2] || !viewBox[3]) {
                    throw new Error('surcouche vectorielle invalide');
                }
                var paths = Array.from(svg.querySelectorAll('path')).map(
                    function (node) {
                        var width = Number(node.getAttribute('stroke-width') || 1);
                        // Classification par épaisseur : département (fin), région (moyen), pays/côte (épais)
                        var kind = width <= 1.0 ? 'department' : (width <= 1.6 ? 'region' : 'country');
                        return {
                            path: new Path2D(node.getAttribute('d') || ''),
                            colour: node.getAttribute('stroke') || '#101116',
                            opacity: Number(node.getAttribute('stroke-opacity') || 1),
                            width: width,
                            lineCap: node.getAttribute('stroke-linecap') || 'butt',
                            lineJoin: node.getAttribute('stroke-linejoin') || 'miter',
                            kind: kind
                        };
                    }
                );
                vectorDefinition = {
                    width: viewBox[2],
                    height: viewBox[3],
                    paths: paths
                };
                scheduleRender();
            }).catch(function () {
                vectorDefinition = null;
            });
        }

        function drawVectors(width, height, pixelRatio) {
            if (!vectorContext || !vectorDefinition) {
                return;
            }
            resizeCanvas(vectorCanvas, width, height, pixelRatio);
            vectorContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            vectorContext.clearRect(0, 0, width, height);
            // Projection UNIQUE (computeMapRect) : parfaitement alignée avec le
            // raster WebGL/2D — plus aucun décalage possible entre les deux.
            var mapRect = computeMapRect(width, height);
            var natH = isWorldDomain() ? 1320.0 : 1640.0;
            var horizontalScale = mapRect.w / 2200.0;
            var verticalScale = mapRect.h / natH;
            vectorContext.save();
            vectorContext.beginPath();
            vectorContext.rect(mapRect.x, mapRect.y, mapRect.w, mapRect.h);
            vectorContext.clip();
            vectorContext.setTransform(
                pixelRatio * horizontalScale,
                0,
                0,
                pixelRatio * verticalScale,
                pixelRatio * mapRect.x,
                pixelRatio * mapRect.y
            );
            var isFrance = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
            if (isFrance) {
                // Copie conforme du moteur AROME interactif
                vectorDefinition.paths.forEach(function (entry) {
                    vectorContext.strokeStyle = entry.colour || '#0d1117';
                    vectorContext.globalAlpha = 1.0;
                    vectorContext.lineCap = 'round';
                    vectorContext.lineJoin = 'round';
                    vectorContext.lineWidth = (entry.width || 1.6) / horizontalScale;
                    vectorContext.stroke(entry.path);
                });
            } else {
                // Mode Europe synoptique
                vectorDefinition.paths.forEach(function (entry) {
                    var isDept = entry.kind === 'department';
                    if (isDept && transform.scale <= 1.35) {
                        return; // Masqué sur la vue globale Europe pour éviter la surcharge
                    }
                    vectorContext.strokeStyle = entry.colour || (isDept ? '#7a828e' : '#0b1220');
                    vectorContext.globalAlpha = isDept ? (transform.scale > 2.0 ? 0.9 : 0.6) : (entry.opacity || 1.0);
                    vectorContext.lineCap = 'round';
                    vectorContext.lineJoin = 'round';
                    vectorContext.lineWidth = (entry.width || (isDept ? 0.8 : 1.8)) / horizontalScale;
                    vectorContext.stroke(entry.path);
                });
            }
            vectorContext.restore();
            vectorContext.globalAlpha = 1;
        }

        var cachedFrontsData = null;
        var cachedFrontsKey = null;
        var synopticPressionImages = {};

        function chainFrontSegments(segments) {
            function ptKey(p) {
                return Math.round(p[0] * 100) + '_' + Math.round(p[1] * 100);
            }
            var adj = new Map();
            for (var i = 0; i < segments.length; i++) {
                var p1 = segments[i][0], p2 = segments[i][1];
                var k1 = ptKey(p1), k2 = ptKey(p2);
                if (!adj.has(k1)) adj.set(k1, []);
                if (!adj.has(k2)) adj.set(k2, []);
                adj.get(k1).push({ nextK: k2, fromP: p1, toP: p2 });
                adj.get(k2).push({ nextK: k1, fromP: p2, toP: p1 });
            }

            var visitedEdges = new Set();
            var polylines = [];

            function makeEdgeId(k1, k2) {
                return k1 < k2 ? (k1 + '#' + k2) : (k2 + '#' + k1);
            }

            var keys = Array.from(adj.keys());
            for (var ki = 0; ki < keys.length; ki++) {
                var startK = keys[ki];
                var edges = adj.get(startK);
                if (edges && edges.length === 1) {
                    var currK = startK;
                    var chain = [];
                    while (true) {
                        var cEdges = adj.get(currK);
                        var nextEdge = null;
                        if (cEdges) {
                            for (var e = 0; e < cEdges.length; e++) {
                                var edge = cEdges[e];
                                var edgeId = makeEdgeId(currK, edge.nextK);
                                if (!visitedEdges.has(edgeId)) {
                                    visitedEdges.add(edgeId);
                                    nextEdge = edge;
                                    break;
                                }
                            }
                        }
                        if (!nextEdge) break;
                        if (chain.length === 0) chain.push(nextEdge.fromP);
                        chain.push(nextEdge.toP);
                        currK = nextEdge.nextK;
                    }
                    if (chain.length >= 2) polylines.push(chain);
                }
            }

            for (var ki = 0; ki < keys.length; ki++) {
                var startK = keys[ki];
                var currK = startK;
                var chain = [];
                while (true) {
                    var cEdges = adj.get(currK);
                    var nextEdge = null;
                    if (cEdges) {
                        for (var e = 0; e < cEdges.length; e++) {
                            var edge = cEdges[e];
                            var edgeId = makeEdgeId(currK, edge.nextK);
                            if (!visitedEdges.has(edgeId)) {
                                visitedEdges.add(edgeId);
                                nextEdge = edge;
                                break;
                            }
                        }
                    }
                    if (!nextEdge) break;
                    if (chain.length === 0) chain.push(nextEdge.fromP);
                    chain.push(nextEdge.toP);
                    currK = nextEdge.nextK;
                }
                if (chain.length >= 3) polylines.push(chain);
            }

            return polylines;
        }

        function chaikinFrontSmooth(poly, iterations) {
            var p = poly;
            for (var iter = 0; iter < iterations; iter++) {
                if (p.length < 3) break;
                var newPoly = [p[0]];
                for (var i = 0; i < p.length - 1; i++) {
                    var p0 = p[i], p1 = p[i + 1];
                    newPoly.push([0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]]);
                    newPoly.push([0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]]);
                }
                newPoly.push(p[p.length - 1]);
                p = newPoly;
            }
            return p;
        }

        function computeTvFrontsData(img, layerKey, maskImg) {
            if (!img || !img.width || !img.height) return null;

            var isEuOrWorld = (typeof isEuropeDomain === 'function' && isEuropeDomain()) || (typeof isWorldDomain === 'function' && isWorldDomain()) || (currentModel.indexOf('_france') === -1);
            var isSynoptic = isEuOrWorld && (layerKey.indexOf('geopotentiel') !== -1 || layerKey.indexOf('pression') !== -1);

            var sampleImg = img;
            var sampleLayerKey = layerKey;
            var isPress = (layerKey.indexOf('pression') !== -1);

            if (isSynoptic && !isPress && layerKey.indexOf('geopotentiel') !== -1 && img && img.src) {
                var pUrl = img.src.replace(/geopotentiel_500(_meteociel)?/, 'pression');
                if (synopticPressionImages[pUrl] && synopticPressionImages[pUrl].complete && synopticPressionImages[pUrl].naturalWidth) {
                    sampleImg = synopticPressionImages[pUrl];
                    sampleLayerKey = 'pression';
                    isPress = true;
                } else {
                    if (!synopticPressionImages[pUrl]) {
                        var pImg = new Image();
                        pImg.crossOrigin = 'anonymous';
                        pImg.onload = function () {
                            synopticPressionImages[pUrl] = pImg;
                            cachedFrontsKey = null;
                            cachedFrontsData = null;
                            if (frontsVisible) {
                                scheduleRender();
                            }
                        };
                        pImg.src = pUrl;
                        synopticPressionImages[pUrl] = pImg;
                    }
                    // Tant que la pression réelle au sol n'est pas chargée, différer pour éviter les faux cartouches Z500
                    return { lines: [], badges: [] };
                }
            }

            var canvasKey = sampleImg._frontsId || (sampleImg._frontsId = 'c_' + Date.now() + '_' + Math.random());
            var key = (sampleImg.src || canvasKey) + '_' + sampleLayerKey + (maskImg ? '_m' : '');
            if (cachedFrontsKey === key && cachedFrontsData) {
                return cachedFrontsData;
            }

            var gw = 110, gh = 82;
            var off = document.createElement('canvas');
            off.width = gw;
            off.height = gh;
            var octx = off.getContext('2d', { willReadFrequently: true });
            octx.drawImage(sampleImg, 0, 0, gw, gh);
            var idata = octx.getImageData(0, 0, gw, gh).data;

            // Masque métropole optionnel pour borner strictement le calcul au territoire français
            var isFranceDomain = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
            var mData = null;
            var realMask = maskImg || (isFranceDomain && typeof tiktokAssets !== 'undefined' && tiktokAssets && tiktokAssets.maskMainland ? tiktokAssets.maskMainland : null);
            if (realMask && realMask.naturalWidth) {
                var mOff = document.createElement('canvas');
                mOff.width = gw;
                mOff.height = gh;
                var mCtx = mOff.getContext('2d', { willReadFrequently: true });
                mCtx.drawImage(realMask, 0, 0, gw, gh);
                mData = mCtx.getImageData(0, 0, gw, gh).data;
            }

            var field = new Float32Array(gw * gh);
            var valid = new Uint8Array(gw * gh);
            var minVal = Infinity, maxVal = -Infinity;

            var isTemp = sampleLayerKey.indexOf('temperature') !== -1;
            var isRain = sampleLayerKey.indexOf('pluie') !== -1 || sampleLayerKey.indexOf('precipitations') !== -1;
            var isWind = sampleLayerKey.indexOf('vent') !== -1 || sampleLayerKey.indexOf('rafales') !== -1;
            var layerPal = window.getLayerPalette ? window.getLayerPalette(sampleLayerKey) : null;

            for (var y = 0; y < gh; y++) {
                for (var x = 0; x < gw; x++) {
                    var idx = (y * gw + x) * 4;
                    var r = idata[idx], g = idata[idx + 1], b = idata[idx + 2], a = idata[idx + 3];
                    var fidx = y * gw + x;
                    var inMainland = mData ? (mData[idx + 3] > 60) : (a > 25);
                    if (inMainland) {
                        var v = null;
                        if (a < 25) {
                            if (layerPal && layerPal.transparent_below !== null && layerPal.transparent_below !== undefined) {
                                v = Number(layerPal.transparent_below);
                            } else {
                                field[fidx] = 0;
                                valid[fidx] = 0;
                                continue;
                            }
                        } else if (layerPal && typeof valueFromColour === 'function') {
                            v = valueFromColour(r, g, b, layerPal);
                        }
                        if (v === null || !Number.isFinite(v)) {
                            v = (r * 0.9 + g * 0.7 - b * 0.4);
                        }
                        field[fidx] = v;
                        valid[fidx] = 1;
                        if (v < minVal) minVal = v;
                        if (v > maxVal) maxVal = v;
                    } else {
                        field[fidx] = 0;
                        valid[fidx] = 0;
                    }
                }
            }

            if (!Number.isFinite(minVal) || maxVal <= minVal) {
                cachedFrontsKey = key;
                cachedFrontsData = { lines: [], badges: [] };
                return cachedFrontsData;
            }

            // Lissage gaussien macro broadcast :
            // Pour la pluie (phénomène intermittent avec frontières nettes sol sec / pluie),
            // rayon compact (1) et préservation stricte des cœurs pluvieux sans dilution à zéro.
            // Pour température et vent, rayon 3 adapté aux grands champs continus.
            var sRad = isRain ? 1 : 3;
            var sSigma = isRain ? 1.0 : 2.8;
            var twoSigmaSq = 2 * sSigma * sSigma;
            var smoothed = new Float32Array(gw * gh);
            for (var y = 0; y < gh; y++) {
                for (var x = 0; x < gw; x++) {
                    var fidx = y * gw + x;
                    if (!valid[fidx]) {
                        smoothed[fidx] = field[fidx];
                        continue;
                    }
                    if (isRain && field[fidx] <= 0.05) {
                        smoothed[fidx] = 0;
                        continue;
                    }
                    var sum = 0, weight = 0;
                    for (var dy = -sRad; dy <= sRad; dy++) {
                        var ny = y + dy;
                        if (ny < 0 || ny >= gh) continue;
                        for (var dx = -sRad; dx <= sRad; dx++) {
                            var nx = x + dx;
                            if (nx < 0 || nx >= gw) continue;
                            var nidx = ny * gw + nx;
                            if (valid[nidx]) {
                                if (isRain && field[nidx] <= 0.05) continue;
                                var w = Math.exp(-(dx * dx + dy * dy) / twoSigmaSq);
                                sum += field[nidx] * w;
                                weight += w;
                            }
                        }
                    }
                    smoothed[fidx] = weight > 0 ? (sum / weight) : field[fidx];
                }
            }

            // Collecte des valeurs valides, extrêmes météo (hotspot/coldspot) et percentiles robustes
            var validVals = [];
            var maxGridVal = -Infinity, maxGridIdx = -1;
            var minGridVal = Infinity, minGridIdx = -1;
            for (var fidx = 0; fidx < gw * gh; fidx++) {
                if (valid[fidx]) {
                    validVals.push(field[fidx]);
                    var sVal = smoothed[fidx];
                    if (sVal > maxGridVal) { maxGridVal = sVal; maxGridIdx = fidx; }
                    if (sVal < minGridVal) { minGridVal = sVal; minGridIdx = fidx; }
                }
            }
            if (validVals.length < 20) {
                cachedFrontsKey = key;
                cachedFrontsData = { lines: [], badges: [] };
                return cachedFrontsData;
            }
            validVals.sort(function (a, b) { return a - b; });
            var pMin = validVals[Math.floor(validVals.length * (isTemp ? 0.01 : 0.04))];
            var pMax = validVals[Math.floor(validVals.length * (isTemp ? 0.99 : 0.96))];
            // ponytail: inclusion impérative des maxima réels pour TOUS les paramètres (température, vent, pluie)
            // pour ne jamais amputer les épisodes pluvieux localisés ou les couloirs de rafales
            if (isTemp) {
                if (maxGridVal > pMax) pMax = Math.max(pMax, maxGridVal - 0.2);
                if (minGridVal < pMin) pMin = Math.min(pMin, minGridVal + 0.2);
            } else if (isWind) {
                if (maxGridVal > pMax) pMax = maxGridVal;
                if (minGridVal < pMin) pMin = Math.max(0, minGridVal);
            } else if (isRain) {
                if (maxGridVal > pMax) pMax = maxGridVal;
                pMin = 0;
            } else {
                if (maxGridVal > pMax) pMax = maxGridVal;
                if (minGridVal < pMin) pMin = minGridVal;
            }
            if (pMax <= pMin) pMax = pMin + 1;

            var isEuOrWorld = (typeof isEuropeDomain === 'function' && isEuropeDomain()) || (typeof isWorldDomain === 'function' && isWorldDomain()) || (currentModel.indexOf('_france') === -1);
            var isSynoptic = isEuOrWorld && (sampleLayerKey.indexOf('geopotentiel') !== -1 || sampleLayerKey.indexOf('pression') !== -1);
            if (isSynoptic) {
                // Détection des centres d'action synoptiques Europe & Monde sur la pression réelle au sol (MSLP en hPa) :
                // D (Dépression en bleu) et A (Anticyclone en rouge) avec pression réelle en hPa.
                // 0 ligne blanche épaisse superflue, 0 cartouche en dam.
                var synopticBadges = [];
                var minCand = [];
                var maxCand = [];
                var sRad = 5;

                for (var sy = sRad; sy < gh - sRad; sy++) {
                    for (var sx = sRad; sx < gw - sRad; sx++) {
                        var cidx = sy * gw + sx;
                        if (!valid[cidx]) continue;
                        var cv = smoothed[cidx];
                        var isMin = true;
                        var isMax = true;
                        for (var dy = -sRad; dy <= sRad; dy++) {
                            for (var dx = -sRad; dx <= sRad; dx++) {
                                if (dx === 0 && dy === 0) continue;
                                if (dx * dx + dy * dy > sRad * sRad) continue;
                                var nidx = (sy + dy) * gw + (sx + dx);
                                if (valid[nidx]) {
                                    var nv = smoothed[nidx];
                                    if (nv < cv || (nv === cv && (dy < 0 || (dy === 0 && dx < 0)))) isMin = false;
                                    if (nv > cv || (nv === cv && (dy < 0 || (dy === 0 && dx < 0)))) isMax = false;
                                }
                                if (!isMin && !isMax) break;
                            }
                            if (!isMin && !isMax) break;
                        }
                        if (isMin) minCand.push({ x: sx, y: sy, val: cv });
                        if (isMax) maxCand.push({ x: sx, y: sy, val: cv });
                    }
                }

                minCand.sort(function (a, b) { return a.val - b.val; });
                maxCand.sort(function (a, b) { return b.val - a.val; });

                var placedMinCenters = [];
                var placedMaxCenters = [];
                // ponytail: espacement calibré pour accueillir les pastilles TV réajustées sans risque de contact
                var minSepSame = 9.0;
                var minSepOpposite = 7.5;

                for (var mi = 0; mi < minCand.length; mi++) {
                    var c = minCand[mi];
                    if (c.val > 1013) continue;
                    var clash = false;
                    for (var pi = 0; pi < placedMinCenters.length; pi++) {
                        var pc = placedMinCenters[pi];
                        var edx = c.x - pc.x, edy = c.y - pc.y;
                        if (edx * edx + edy * edy < minSepSame * minSepSame) { clash = true; break; }
                    }
                    if (!clash) {
                        for (var pi = 0; pi < placedMaxCenters.length; pi++) {
                            var pc = placedMaxCenters[pi];
                            var edx = c.x - pc.x, edy = c.y - pc.y;
                            if (edx * edx + edy * edy < minSepOpposite * minSepOpposite) { clash = true; break; }
                        }
                    }
                    if (clash) continue;
                    placedMinCenters.push(c);

                    var hPa = Math.min(1055, Math.max(920, Math.round(c.val)));
                    synopticBadges.push({
                        u: c.x / (gw - 1),
                        v: c.y / (gh - 1),
                        isSynoptic: true,
                        actionType: 'D',
                        label: 'D',
                        pressureText: hPa + ' hPa',
                        color: '#0284c7',
                        clearance: 99
                    });
                    if (synopticBadges.filter(function(b) { return b.actionType === 'D'; }).length >= 6) break;
                }

                for (var ma = 0; ma < maxCand.length; ma++) {
                    var c = maxCand[ma];
                    if (c.val < 1015) continue;
                    var clash = false;
                    for (var pi = 0; pi < placedMaxCenters.length; pi++) {
                        var pc = placedMaxCenters[pi];
                        var edx = c.x - pc.x, edy = c.y - pc.y;
                        if (edx * edx + edy * edy < minSepSame * minSepSame) { clash = true; break; }
                    }
                    if (!clash) {
                        for (var pi = 0; pi < placedMinCenters.length; pi++) {
                            var pc = placedMinCenters[pi];
                            var edx = c.x - pc.x, edy = c.y - pc.y;
                            if (edx * edx + edy * edy < minSepOpposite * minSepOpposite) { clash = true; break; }
                        }
                    }
                    if (clash) continue;
                    placedMaxCenters.push(c);

                    var hPa = Math.min(1055, Math.max(920, Math.round(c.val)));
                    synopticBadges.push({
                        u: c.x / (gw - 1),
                        v: c.y / (gh - 1),
                        isSynoptic: true,
                        actionType: 'A',
                        label: 'A',
                        pressureText: hPa + ' hPa',
                        color: '#dc2626',
                        clearance: 99
                    });
                    if (synopticBadges.filter(function(b) { return b.actionType === 'A'; }).length >= 6) break;
                }

                cachedFrontsKey = key;
                cachedFrontsData = { lines: [], badges: synopticBadges };
                return cachedFrontsData;
            }

            // ponytail: alignement strict des lignes de front sur les vrais paliers des cartouches TV
            // pour qu'aucune ligne ne sépare deux cartouches identiques
            var range = pMax - pMin;
            var stepSize = 2;
            var thresholds = [];
            if (isTemp) {
                stepSize = range > 24 ? 4 : 2;
                var firstTh = Math.ceil((pMin + stepSize * 0.5) / stepSize) * stepSize;
                for (var th = firstTh; th <= pMax - stepSize * 0.4; th += stepSize) {
                    thresholds.push(th);
                }
            } else if (isRain) {
                // Isohyètes broadcast françaises (seuils ronds calibrés sur le cumul max)
                if (pMax < 1.0) {
                    thresholds = [];
                } else if (pMax <= 6.0) {
                    stepSize = 1;
                    thresholds = [1, 2, 4];
                } else if (pMax <= 15.0) {
                    stepSize = 2;
                    thresholds = [2, 5, 10];
                } else if (pMax <= 35.0) {
                    stepSize = 5;
                    thresholds = [2, 5, 10, 20];
                } else if (pMax <= 70.0) {
                    stepSize = 10;
                    thresholds = [5, 10, 20, 35, 50];
                } else if (pMax <= 120.0) {
                    stepSize = 15;
                    thresholds = [5, 15, 30, 50, 75, 100];
                } else {
                    stepSize = 25;
                    thresholds = [10, 25, 50, 75, 100, 125, 150];
                }
                thresholds = thresholds.filter(function (t) { return t <= pMax - 0.4; });
            } else if (isWind) {
                // ponytail: Isotaches broadcast françaises harmonisées comme les températures
                // Découpage progressif (10, 20, 30... ou 15, 30, 45...) couvrant tout le gradient national
                stepSize = (range > 80) ? 20 : ((range > 45) ? 15 : 10);
                var minTh = (pMax > 80) ? 30 : ((pMax > 55) ? 20 : 10);
                var firstTh = Math.max(minTh, Math.ceil((pMin + 1.0) / stepSize) * stepSize);
                for (var th = firstTh; th <= pMax - stepSize * 0.35; th += stepSize) {
                    thresholds.push(th);
                }
                if (thresholds.length === 0 && pMax >= 15) {
                    thresholds.push(Math.round(pMax - 5));
                }
            } else {
                stepSize = Math.max(1, Math.round(range / 5));
                var firstTh = Math.ceil((pMin + stepSize * 0.5) / stepSize) * stepSize;
                for (var th = firstTh; th <= pMax - stepSize * 0.4; th += stepSize) {
                    thresholds.push(th);
                }
            }
            if (thresholds.length === 0 && pMax > pMin) {
                thresholds.push(Math.round((pMin + pMax) / 2));
            }

            // Définition des bandes thermiques intégrales alignées sur ces mêmes seuils
            var bands = [];
            bands.push({ low: -Infinity, high: thresholds[0], type: 'min' });
            for (var i = 0; i < thresholds.length - 1; i++) {
                bands.push({ low: thresholds[i], high: thresholds[i + 1], type: 'mid' });
            }
            bands.push({ low: thresholds[thresholds.length - 1], high: Infinity, type: 'max' });

            // Cartouches TV universels par composantes connexes (îlots, péninsules, plaines, vallées)
            var badges = [];
            var dist = new Float32Array(gw * gh);
            var compLabels = new Int32Array(gw * gh);

            for (var bi = 0; bi < bands.length; bi++) {
                var band = bands[bi];
                var tLow = band.low;
                var tHigh = band.high;

                // 1. Détection des composantes connexes (BFS flood-fill)
                for (var f = 0; f < gw * gh; f++) compLabels[f] = 0;
                var nextLbl = 1;
                var components = [];

                for (var y = 0; y < gh; y++) {
                    for (var x = 0; x < gw; x++) {
                        var idx = y * gw + x;
                        if (valid[idx] && smoothed[idx] >= tLow && smoothed[idx] < tHigh && compLabels[idx] === 0) {
                            var curLbl = nextLbl++;
                            var q = [idx];
                            compLabels[idx] = curLbl;
                            var qHead = 0;
                            var hasMax = (idx === maxGridIdx);
                            var hasMin = (idx === minGridIdx);
                            while (qHead < q.length) {
                                var cidx = q[qHead++];
                                if (cidx === maxGridIdx) hasMax = true;
                                if (cidx === minGridIdx) hasMin = true;
                                var cx = cidx % gw;
                                var cy = Math.floor(cidx / gw);
                                if (cx > 0) { var n = cidx - 1; if (valid[n] && smoothed[n] >= tLow && smoothed[n] < tHigh && compLabels[n] === 0) { compLabels[n] = curLbl; q.push(n); } }
                                if (cx < gw - 1) { var n = cidx + 1; if (valid[n] && smoothed[n] >= tLow && smoothed[n] < tHigh && compLabels[n] === 0) { compLabels[n] = curLbl; q.push(n); } }
                                if (cy > 0) { var n = cidx - gw; if (valid[n] && smoothed[n] >= tLow && smoothed[n] < tHigh && compLabels[n] === 0) { compLabels[n] = curLbl; q.push(n); } }
                                if (cy < gh - 1) { var n = cidx + gw; if (valid[n] && smoothed[n] >= tLow && smoothed[n] < tHigh && compLabels[n] === 0) { compLabels[n] = curLbl; q.push(n); } }
                            }
                            // ponytail: seuil de taille adapté pour ne jamais éliminer les poches pluvieuses et plaines étroites
                            var minCompSize = (hasMax || bi === bands.length - 1 || isRain) ? 2 : 3;
                            if (q.length >= minCompSize) {
                                components.push({
                                    label: curLbl,
                                    size: q.length,
                                    bandIdx: bi,
                                    containsMax: hasMax,
                                    containsMin: hasMin
                                });
                            }
                        }
                    }
                }

                // 2. Pour chaque zone (composante), trouver son pôle d'inaccessibilité (centre le plus profond)
                for (var ci = 0; ci < components.length; ci++) {
                    var compInfo = components[ci];
                    var curLbl = compInfo.label;
                    var cSize = compInfo.size;

                    // Initialiser le masque pour cette composante
                    for (var f = 0; f < gw * gh; f++) {
                        dist[f] = (compLabels[f] === curLbl) ? 9999 : 0;
                    }

                    // 2 passes distance transform
                    for (var y = 0; y < gh; y++) {
                        for (var x = 0; x < gw; x++) {
                            var idx = y * gw + x;
                            if (dist[idx] > 0) {
                                var d = dist[idx];
                                if (x > 0) d = Math.min(d, dist[idx - 1] + 1);
                                if (y > 0) d = Math.min(d, dist[(y - 1) * gw + x] + 1);
                                if (x > 0 && y > 0) d = Math.min(d, dist[(y - 1) * gw + (x - 1)] + 1.414);
                                if (x < gw - 1 && y > 0) d = Math.min(d, dist[(y - 1) * gw + (x + 1)] + 1.414);
                                dist[idx] = d;
                            }
                        }
                    }
                    for (var y = gh - 1; y >= 0; y--) {
                        for (var x = gw - 1; x >= 0; x--) {
                            var idx = y * gw + x;
                            if (dist[idx] > 0) {
                                var d = dist[idx];
                                if (x < gw - 1) d = Math.min(d, dist[idx + 1] + 1);
                                if (y < gh - 1) d = Math.min(d, dist[(y + 1) * gw + x] + 1);
                                if (x < gw - 1 && y < gh - 1) d = Math.min(d, dist[(y + 1) * gw + (x + 1)] + 1.414);
                                if (x > 0 && y < gh - 1) d = Math.min(d, dist[(y + 1) * gw + (x - 1)] + 1.414);
                                dist[idx] = d;
                            }
                        }
                    }

                    // ponytail: Cartouches broadcast équilibrés : 1 à 2 pôles maximum par zone pour éviter la répétition
                    var maxPoles = (compInfo.containsMax || compInfo.containsMin) ? 1 : Math.min(2, Math.max(1, Math.ceil(cSize / 80)));
                    for (var pi = 0; pi < maxPoles; pi++) {
                        var maxD = 0, maxIdx = -1;
                        for (var f = 0; f < gw * gh; f++) {
                            if (compLabels[f] === curLbl && dist[f] > maxD) {
                                maxD = dist[f];
                                maxIdx = f;
                            }
                        }
                        // Si pôle d'inaccessibilité faible mais zone contenant l'extrême national, utiliser l'emplacement du pic
                        if (maxD < 0.25 || maxIdx === -1) {
                            if (compInfo.containsMax && maxGridIdx !== -1 && compLabels[maxGridIdx] === curLbl) {
                                maxIdx = maxGridIdx;
                                maxD = 1.0;
                            } else {
                                break;
                            }
                        }

                        var px = maxIdx % gw;
                        var py = Math.floor(maxIdx / gw);

                        // Valeur représentative locale
                        var sampleVals = [];
                        for (var dy = -2; dy <= 2; dy++) {
                            var ny = py + dy;
                            if (ny < 0 || ny >= gh) continue;
                            for (var dx = -2; dx <= 2; dx++) {
                                var nx = px + dx;
                                if (nx < 0 || nx >= gw) continue;
                                var nidx = ny * gw + nx;
                                if (compLabels[nidx] === curLbl) sampleVals.push(smoothed[nidx]);
                            }
                        }
                        sampleVals.sort(function (a, b) { return a - b; });
                        var medVal = sampleVals.length ? sampleVals[Math.floor(sampleVals.length / 2)] : smoothed[maxIdx];

                        var label = '';
                        if (isTemp) {
                            if (band.type === 'min') {
                                var s0 = Math.floor(medVal / stepSize) * stepSize;
                                var s1 = s0 + stepSize;
                                if (s1 > Math.round(band.high)) { s1 = Math.round(band.high); s0 = s1 - stepSize; }
                                label = s0 + ' à ' + s1 + ' °C';
                            } else if (band.type === 'max') {
                                var s0 = Math.floor(medVal / stepSize) * stepSize;
                                if (s0 < Math.round(band.low)) s0 = Math.round(band.low);
                                var s1 = s0 + stepSize;
                                label = s0 + ' à ' + s1 + ' °C';
                            } else {
                                label = Math.round(band.low) + ' à ' + Math.round(band.high) + ' °C';
                            }
                        } else if (isRain) {
                            if (medVal < 1.2 && !compInfo.containsMax) continue; // Pas de cartouche superflu 0 mm sur zones sèches
                            if (band.type === 'min') {
                                label = '< ' + Math.round(band.high) + ' mm';
                            } else if (band.type === 'max') {
                                var r0 = Math.round(band.low);
                                var r1 = Math.round(Math.max(medVal, band.low + stepSize));
                                label = (r1 > r0 ? (r0 + ' à ' + r1) : ('> ' + r0)) + ' mm';
                            } else {
                                label = Math.round(band.low) + ' à ' + Math.round(band.high) + ' mm';
                            }
                        } else if (isWind) {
                            if (band.type === 'min') {
                                var s0 = Math.floor(medVal / stepSize) * stepSize;
                                var s1 = s0 + stepSize;
                                if (s1 > Math.round(band.high)) { s1 = Math.round(band.high); s0 = Math.max(0, s1 - stepSize); }
                                label = (s0 <= 0 ? ('< ' + s1) : (s0 + ' à ' + s1)) + ' km/h';
                            } else if (band.type === 'max') {
                                var w0 = Math.round(band.low);
                                var w1 = Math.round(Math.max(medVal, band.low + stepSize));
                                label = (w1 > w0 ? (w0 + ' à ' + w1) : ('> ' + w0)) + ' km/h';
                            } else {
                                label = Math.round(band.low) + ' à ' + Math.round(band.high) + ' km/h';
                            }
                        } else if (layerKey.indexOf('neige') !== -1) {
                            var n0 = Math.floor(medVal / 5) * 5;
                            var n1 = n0 + 5;
                            label = (n0 === 0 ? '< 5' : (n0 + ' à ' + n1)) + ' cm';
                        } else if (layerKey.indexOf('vagues') !== -1) {
                            var wg0 = Math.floor(medVal);
                            var wg1 = wg0 + 1;
                            label = wg0 + ' à ' + wg1 + ' m';
                        } else {
                            var uName = (layerPal && layerPal.unit) || '';
                            if (uName) {
                                label = (Math.abs(medVal) < 10 && layerPal.decimals > 0 ? medVal.toFixed(1) : Math.round(medVal)) + ' ' + uName;
                            } else {
                                label = Math.round(medVal) + '°';
                            }
                        }

                        var isBretagne = isFranceDomain && (px < 35 && py >= 18 && py <= 38);
                        // Recentrage de la Bretagne vers l'intérieur (Loudéac/Centre-Bretagne) pour éviter la côte et le bord gauche
                        var finalPx = isBretagne ? Math.max(23.5, px) : px;
                        // Ne pas surélever vers le nord si on est sur la frange littorale sud (Nîmes / Camargue / PACA)
                        var shiftedPy = (py > 54) ? py : Math.max(2, py - 1.0);

                        badges.push({
                            u: finalPx / (gw - 1),
                            v: shiftedPy / (gh - 1),
                            label: label,
                            clearance: maxD,
                            isBretagne: isBretagne,
                            isHotspot: !!compInfo.containsMax,
                            isColdspot: !!compInfo.containsMin,
                            compId: curLbl,
                            compSize: cSize
                        });

                        // Rayon d'exclusion intra-composante (espacer largement les pôles au sein d'une même bande)
                        for (var ey = Math.max(0, py - 12); ey <= Math.min(gh - 1, py + 12); ey++) {
                            for (var ex = Math.max(0, px - 18); ex <= Math.min(gw - 1, px + 18); ex++) {
                                var edx = ex - px, edy = ey - py;
                                if ((edx * edx) / 324.0 + (edy * edy) / 144.0 <= 1.0) {
                                    dist[ey * gw + ex] = 0;
                                }
                            }
                        }
                    }
                }
            }

            // 3. Détection des sommets et cuvettes locales fermées (bullseyes isolés comme Albi, Rodez, poches pluvieuses)
            if (isFranceDomain) {
                var sRadExt = 3;
                for (var ey = sRadExt; ey < gh - sRadExt; ey++) {
                    for (var ex = sRadExt; ex < gw - sRadExt; ex++) {
                        var eidx = ey * gw + ex;
                        if (!valid[eidx]) continue;
                        var extVal = smoothed[eidx];
                        if (isRain && extVal < 1.0) continue;
                        var isLocalPeak = true;
                        var isLocalValley = true;
                        for (var ddy = -sRadExt; ddy <= sRadExt; ddy++) {
                            for (var ddx = -sRadExt; ddx <= sRadExt; ddx++) {
                                if (ddx === 0 && ddy === 0) continue;
                                if (ddx * ddx + ddy * ddy > sRadExt * sRadExt) continue;
                                var nnidx = (ey + ddy) * gw + (ex + ddx);
                                if (valid[nnidx]) {
                                    var nnv = smoothed[nnidx];
                                    if (nnv >= extVal) isLocalPeak = false;
                                    if (nnv <= extVal) isLocalValley = false;
                                }
                            }
                        }
                        if ((isRain || isWind) && isLocalValley) isLocalValley = false;
                        if (isLocalPeak || isLocalValley) {
                            var diffProminence = 0;
                            for (var ddy = -sRadExt; ddy <= sRadExt; ddy++) {
                                for (var ddx = -sRadExt; ddx <= sRadExt; ddx++) {
                                    if (ddx * ddx + ddy * ddy === sRadExt * sRadExt) {
                                        var nnidx = (ey + ddy) * gw + (ex + ddx);
                                        if (valid[nnidx]) diffProminence = Math.max(diffProminence, Math.abs(extVal - smoothed[nnidx]));
                                    }
                                }
                            }
                            if (diffProminence >= (isRain ? 20 : (isTemp ? 2.0 : 12))) {
                                var pLabel = '';
                                for (var bi = 0; bi < bands.length; bi++) {
                                    var bnd = bands[bi];
                                    if (extVal >= bnd.low && extVal < bnd.high) {
                                        if (isTemp) {
                                            pLabel = (bnd.type === 'min' ? ('< ' + Math.round(bnd.high)) : (bnd.type === 'max' ? ('> ' + Math.round(bnd.low)) : (Math.round(bnd.low) + ' à ' + Math.round(bnd.high)))) + ' °C';
                                        } else if (isRain) {
                                            pLabel = (bnd.type === 'min' ? ('< ' + Math.round(bnd.high)) : (bnd.type === 'max' ? ('> ' + Math.round(bnd.low)) : (Math.round(bnd.low) + ' à ' + Math.round(bnd.high)))) + ' mm';
                                        } else if (isWind) {
                                            pLabel = (bnd.type === 'min' ? ('< ' + Math.round(bnd.high)) : (bnd.type === 'max' ? ('> ' + Math.round(bnd.low)) : (Math.round(bnd.low) + ' à ' + Math.round(bnd.high)))) + ' km/h';
                                        }
                                        break;
                                    }
                                }
                                if (pLabel) {
                                    badges.push({
                                        u: ex / (gw - 1),
                                        v: ey / (gh - 1),
                                        label: pLabel,
                                        clearance: 12.0,
                                        isBretagne: false,
                                        isHotspot: false,
                                        isColdspot: false,
                                        compId: 88800 + ey * gw + ex,
                                        compSize: 20
                                    });
                                }
                            }
                        }
                    }
                }
            }

            // Éliminer les chevauchements en garantissant impérativement que CHAQUE zone a son cartouche
            // et que le point le plus chaud de France (Nîmes, Basse vallée du Rhône, PACA) est TOUJOURS présent
            var bretagneBadges = isFranceDomain ? badges.filter(function (b) { return b.isBretagne; }) : [];
            var otherBadges = isFranceDomain ? badges.filter(function (b) { return !b.isBretagne; }) : badges;
            var filteredBadges = [];
            if (bretagneBadges.length) {
                bretagneBadges.sort(function (a, b) { return b.clearance - a.clearance; });
                filteredBadges.push(bretagneBadges[0]);
            }

            // Trier pour prioriser impérativement :
            // 1. Le pôle de chaleur maximale nationale (Hotspot)
            // 2. Le pôle de fraîcheur minimale nationale (Coldspot)
            // 3. Les zones les plus nettes et profondes (clearance)
            otherBadges.sort(function (a, b) {
                if (a.isHotspot && !b.isHotspot) return -1;
                if (!a.isHotspot && b.isHotspot) return 1;
                if (a.isColdspot && !b.isColdspot) return -1;
                if (!a.isColdspot && b.isColdspot) return 1;
                return b.clearance - a.clearance;
            });

            var coveredComps = new Set();
            if (filteredBadges.length && filteredBadges[0].compId) {
                coveredComps.add(filteredBadges[0].compId);
            }

            var labelCounts = {};
            for (var fi = 0; fi < filteredBadges.length; fi++) {
                var lbl = filteredBadges[fi].label;
                labelCounts[lbl] = (labelCounts[lbl] || 0) + 1;
            }

            // Passe 1 : Garantir un cartouche central pour chaque zone distincte
            for (var bi = 0; bi < otherBadges.length; bi++) {
                var candidate = otherBadges[bi];
                if (coveredComps.has(candidate.compId)) continue;

                // ponytail: limitation équilibrée par type de libellé :
                // - Cartouche de seuil minimal (< X mm ou < X km/h) : jusqu'à 3 sur le pays (ex: Bretagne, Picardie, Lorraine)
                // - Cartouches de paliers intermédiaires : jusqu'à 5 sur le pays si bien espacés géographiquement
                var isMinLabel = candidate.label.indexOf('<') === 0;
                var maxAllowed = isMinLabel ? 3 : 5;
                if ((labelCounts[candidate.label] || 0) >= maxAllowed && !(candidate.isHotspot && candidate.compId === 99999)) {
                    continue;
                }

                var tooClose = false;
                for (var fi = 0; fi < filteredBadges.length; fi++) {
                    var du = (candidate.u - filteredBadges[fi].u) * gw;
                    var dv = (candidate.v - filteredBadges[fi].v) * gh;
                    var sameComp = (candidate.compId === filteredBadges[fi].compId);
                    var isSameLabel = (candidate.label === filteredBadges[fi].label);
                    var normDist = isSameLabel
                        ? ((du * du) / 200.0 + (dv * dv) / 50.0)
                        : (sameComp
                            ? ((du * du) / 40.0 + (dv * dv) / 10.0)
                            : ((du * du) / 25.0 + (dv * dv) / 6.5));
                    if (normDist < 1.0) {
                        if (candidate.isHotspot) {
                            // Le pôle maximal national évince tout badge secondaire concurrent
                            filteredBadges.splice(fi, 1);
                            fi--;
                            continue;
                        }
                        tooClose = true;
                        break;
                    }
                }
                if (!tooClose) {
                    filteredBadges.push(candidate);
                    coveredComps.add(candidate.compId);
                    labelCounts[candidate.label] = (labelCounts[candidate.label] || 0) + 1;
                }
            }

            // Passe 2 : Ajouter des cartouches secondaires pour les zones étendues bien espacées
            for (var bi = 0; bi < otherBadges.length; bi++) {
                var candidate = otherBadges[bi];
                if (filteredBadges.indexOf(candidate) !== -1) continue;

                var isMinLabel = candidate.label.indexOf('<') === 0;
                var maxAllowed = isMinLabel ? 3 : 5;
                if ((labelCounts[candidate.label] || 0) >= maxAllowed) continue;

                var tooClose = false;
                for (var fi = 0; fi < filteredBadges.length; fi++) {
                    var du = (candidate.u - filteredBadges[fi].u) * gw;
                    var dv = (candidate.v - filteredBadges[fi].v) * gh;
                    var isSameLabel = (candidate.label === filteredBadges[fi].label);
                    var normDist = isSameLabel
                        ? ((du * du) / 256.0 + (dv * dv) / 64.0)
                        : ((du * du) / 36.0 + (dv * dv) / 9.0);
                    if (normDist < 1.0) {
                        tooClose = true;
                        break;
                    }
                }
                if (!tooClose) {
                    filteredBadges.push(candidate);
                    labelCounts[candidate.label] = (labelCounts[candidate.label] || 0) + 1;
                }
            }

            // ponytail: Garantie absolue TV météo : le pôle maximal de France (ex: Nîmes / PACA)
            // DOIT TOUJOURS avoir son cartouche visible sur la carte
            if ((isTemp || isWind || (isRain && maxGridVal >= 1.5)) && maxGridIdx !== -1) {
                var hasHotspot = filteredBadges.some(function (b) { return b.isHotspot; });
                if (!hasHotspot) {
                    var hx = maxGridIdx % gw;
                    var hy = Math.floor(maxGridIdx / gw);
                    var hotLabel = '';
                    if (isTemp) {
                        var s0 = Math.floor(maxGridVal / stepSize) * stepSize;
                        var s1 = s0 + stepSize;
                        hotLabel = s0 + ' à ' + s1 + ' °C';
                    } else if (isRain) {
                        var r0 = Math.floor(maxGridVal / stepSize) * stepSize;
                        var r1 = r0 + stepSize;
                        hotLabel = (r0 === 0 ? '< ' + stepSize : (r0 + ' à ' + r1)) + ' mm';
                    } else if (isWind) {
                        var w0 = Math.floor(maxGridVal / stepSize) * stepSize;
                        var w1 = w0 + stepSize;
                        hotLabel = w0 + ' à ' + w1 + ' km/h';
                    }
                    var hotBadge = {
                        u: hx / (gw - 1),
                        v: (hy > 54 ? hy : Math.max(2, hy - 1.0)) / (gh - 1),
                        label: hotLabel,
                        clearance: 99,
                        isBretagne: false,
                        isHotspot: true,
                        isColdspot: false,
                        compId: 99999,
                        compSize: 10
                    };
                    filteredBadges = filteredBadges.filter(function (fb) {
                        var du = (hotBadge.u - fb.u) * gw;
                        var dv = (hotBadge.v - fb.v) * gh;
                        var normDist = (du * du) / 49.0 + (dv * dv) / 10.24;
                        return normDist >= 1.0;
                    });
                    filteredBadges.unshift(hotBadge);
                }
            }

            badges = filteredBadges.slice(0, 36);

            function interpolate(v1, v2, th) {
                if (Math.abs(v2 - v1) < 1e-6) return 0.5;
                return Math.max(0.0, Math.min(1.0, (th - v1) / (v2 - v1)));
            }

            var tvLines = [];
            for (var ti = 0; ti < thresholds.length; ti++) {
                var lv = thresholds[ti];
                var segments = [];
                for (var y = 0; y < gh - 1; y++) {
                    for (var x = 0; x < gw - 1; x++) {
                        var i0 = y * gw + x;
                        var i1 = y * gw + (x + 1);
                        var i2 = (y + 1) * gw + (x + 1);
                        var i3 = (y + 1) * gw + x;
                        if (!valid[i0] || !valid[i1] || !valid[i2] || !valid[i3]) continue;

                        var v_tl = smoothed[i0];
                        var v_tr = smoothed[i1];
                        var v_br = smoothed[i2];
                        var v_bl = smoothed[i3];

                        var caseIdx = 0;
                        if (v_tl >= lv) caseIdx |= 8;
                        if (v_tr >= lv) caseIdx |= 4;
                        if (v_br >= lv) caseIdx |= 2;
                        if (v_bl >= lv) caseIdx |= 1;

                        if (caseIdx === 0 || caseIdx === 15) continue;

                        var t_pt = [x + interpolate(v_tl, v_tr, lv), y];
                        var r_pt = [x + 1, y + interpolate(v_tr, v_br, lv)];
                        var b_pt = [x + interpolate(v_bl, v_br, lv), y + 1];
                        var l_pt = [x, y + interpolate(v_tl, v_bl, lv)];

                        if (caseIdx === 1 || caseIdx === 14) segments.push([l_pt, b_pt]);
                        else if (caseIdx === 2 || caseIdx === 13) segments.push([b_pt, r_pt]);
                        else if (caseIdx === 3 || caseIdx === 12) segments.push([l_pt, r_pt]);
                        else if (caseIdx === 4 || caseIdx === 11) segments.push([t_pt, r_pt]);
                        else if (caseIdx === 5) { segments.push([l_pt, t_pt]); segments.push([b_pt, r_pt]); }
                        else if (caseIdx === 6 || caseIdx === 9) segments.push([t_pt, b_pt]);
                        else if (caseIdx === 7 || caseIdx === 8) segments.push([l_pt, t_pt]);
                        else if (caseIdx === 10) { segments.push([l_pt, b_pt]); segments.push([t_pt, r_pt]); }
                    }
                }

                var polys = chainFrontSegments(segments);
                for (var pi = 0; pi < polys.length; pi++) {
                    var poly = polys[pi];
                    // ponytail: seuils calibrés selon la nature physique :
                    // les précipitations et couloirs de vent sont localisés (pluie convective, vallées),
                    // tandis que les masses d'air thermiques traversent le pays entier.
                    var minLen = isRain ? 5 : (isWind ? 8 : 18);
                    var minSpan = isRain ? 3 : (isWind ? 5 : 12);
                    if (poly.length < minLen) continue;
                    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                    for (var ptI = 0; ptI < poly.length; ptI++) {
                        var pt = poly[ptI];
                        if (pt[0] < minX) minX = pt[0];
                        if (pt[0] > maxX) maxX = pt[0];
                        if (pt[1] < minY) minY = pt[1];
                        if (pt[1] > maxY) maxY = pt[1];
                    }
                    if (Math.max(maxX - minX, maxY - minY) < minSpan) continue;
                    var smoothPoly = chaikinFrontSmooth(poly, 4);
                    var normPts = [];
                    for (var si = 0; si < smoothPoly.length; si++) {
                        normPts.push([
                            smoothPoly[si][0] / (gw - 1),
                            smoothPoly[si][1] / (gh - 1)
                        ]);
                    }
                    tvLines.push(normPts);
                }
            }

            cachedFrontsKey = key;
            cachedFrontsData = { lines: tvLines, badges: badges };
            return cachedFrontsData;
        }

        function drawTvFronts(width, height, pixelRatio) {
            if (!frontsCanvas) return;
            resizeCanvas(frontsCanvas, width, height, pixelRatio);
            if (!frontsContext) return;
            frontsContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            frontsContext.clearRect(0, 0, width, height);
            if (!frontsVisible || !currentWeatherImage) return;

            var isFranceDom = (currentModel.indexOf('_france') !== -1) || (manifest && manifest.bounds && manifest.bounds.projection === 'mercator');
            var fMask = (isFranceDom && typeof tiktokAssets !== 'undefined' && tiktokAssets && tiktokAssets.maskMainland) ? tiktokAssets.maskMainland : null;
            var frontsData = computeTvFrontsData(currentWeatherImage, currentLayer, fMask);
            if (!frontsData || (!frontsData.lines.length && !frontsData.badges.length)) return;

            var mapRect = computeMapRect(width, height);
            var natH = isWorldDomain() ? 1320.0 : 1640.0;
            var horizontalScale = mapRect.w / 2200.0;
            var verticalScale = mapRect.h / natH;
            var zoomFactor = Math.max(1.0, (transform && transform.scale) ? transform.scale : 1.0);

            frontsContext.save();
            frontsContext.beginPath();
            frontsContext.rect(mapRect.x, mapRect.y, mapRect.w, mapRect.h);
            frontsContext.clip();

            frontsContext.setTransform(
                pixelRatio * horizontalScale,
                0,
                0,
                pixelRatio * verticalScale,
                pixelRatio * mapRect.x,
                pixelRatio * mapRect.y
            );

            // 1. Tracé vectoriel direct des lignes blanches TV
            // Sur France entière (zoomFactor <= 1.05), épaisseur broadcast affirmée (7.5px à l'écran).
            // Sur zoom régional, rendu similaire puissant et net (6.5px à l'écran).
            var screenLineWidth = (zoomFactor <= 1.05) ? 7.5 : 6.5;
            frontsContext.lineCap = 'round';
            frontsContext.lineJoin = 'round';
            frontsContext.shadowColor = 'rgba(0, 0, 0, 0.85)';
            frontsContext.shadowBlur = (zoomFactor <= 1.05 ? 12.0 : 10.0) / horizontalScale;
            frontsContext.shadowOffsetX = (zoomFactor <= 1.05 ? 3.5 : 3.0) / horizontalScale;
            frontsContext.shadowOffsetY = (zoomFactor <= 1.05 ? 3.5 : 3.0) / horizontalScale;
            frontsContext.strokeStyle = '#ffffff';
            frontsContext.lineWidth = screenLineWidth / horizontalScale;

            for (var li = 0; li < frontsData.lines.length; li++) {
                var line = frontsData.lines[li];
                if (line.length < 2) continue;
                frontsContext.beginPath();
                frontsContext.moveTo(line[0][0] * 2200.0, line[0][1] * natH);
                for (var pi = 1; pi < line.length; pi++) {
                    frontsContext.lineTo(line[pi][0] * 2200.0, line[pi][1] * natH);
                }
                frontsContext.stroke();
            }

            // 2. Tracer les cartouches de plages TV au cœur de chaque zone
            if (frontsData.badges.length) {
                frontsContext.shadowColor = 'rgba(0, 0, 0, 0.75)';
                frontsContext.shadowBlur = 10 / zoomFactor;
                frontsContext.shadowOffsetX = 3.5 / zoomFactor;
                frontsContext.shadowOffsetY = 3.5 / zoomFactor;

                var fontSize = Math.max(12, Math.round(38 / zoomFactor));
                frontsContext.font = 'bold ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                frontsContext.textAlign = 'center';
                frontsContext.textBaseline = 'middle';

                var allBadges = frontsData.badges.slice();
                // Ajout cartouche Corse propre si domaine France
                if (!isEuropeDomain() && !isWorldDomain() && window.getLayerPalette && typeof valueFromColour === 'function' && samplerContext) {
                    try {
                        var cPix = samplerContext.getImageData(1760, 1310, 1, 1).data;
                        if (cPix[3] > 20) {
                            var cVal = valueFromColour(cPix[0], cPix[1], cPix[2], window.getLayerPalette(currentLayer));
                            if (cVal !== null && Number.isFinite(cVal)) {
                                var isRainCorse = (currentLayer.indexOf('pluie') !== -1 || currentLayer.indexOf('precipitations') !== -1);
                                if (isRainCorse && cVal < 0.8) {
                                    // Pas de cartouche 0 mm sur la Corse sans pluie
                                } else {
                                    var cLabel = '';
                                    if (currentLayer.indexOf('temperature') !== -1) {
                                        var c0 = Math.floor(cVal / 2) * 2;
                                        var c1 = c0 + 2;
                                        cLabel = c0 + ' à ' + c1 + ' °C';
                                    } else if (isRainCorse) {
                                        var cr0 = Math.max(0, Math.floor(cVal / 5) * 5);
                                        cLabel = (cVal < 1 ? '< 1 mm' : (cr0 === 0 ? '< 5 mm' : (cr0 + ' à ' + (cr0 + 5) + ' mm')));
                                    } else if (currentLayer.indexOf('vent') !== -1 || currentLayer.indexOf('rafales') !== -1) {
                                        var cw0 = Math.floor(cVal / 10) * 10;
                                        cLabel = cw0 + ' à ' + (cw0 + 10) + ' km/h';
                                    } else {
                                        var uName = (window.getLayerPalette && window.getLayerPalette(currentLayer) && window.getLayerPalette(currentLayer).unit) || '';
                                        cLabel = Math.round(cVal) + (uName ? (' ' + uName) : '°');
                                    }
                                    allBadges.push({
                                        u: 1700 / 2200.0,
                                        v: 1310 / natH,
                                        label: cLabel
                                    });
                                }
                            }
                        }
                    } catch (eC) {}
                }

                var occupied = [];
                for (var bi = 0; bi < allBadges.length; bi++) {
                    var badge = allBadges[bi];
                    var bx = badge.u * 2200.0;
                    var by = badge.v * natH;

                    if (badge.isSynoptic) {
                        // ponytail: dimensions ajustées équilibrées (~28% plus compactes que géantes, nettes et lisibles)
                        var radius = Math.round(58 / zoomFactor);
                        var discColor = (badge.actionType === 'D') ? '#0284c7' : '#dc2626';

                        var scBx = bx * horizontalScale + mapRect.x;
                        var scBy = by * verticalScale + mapRect.y;
                        var scR = radius * horizontalScale;
                        var bRect = { left: scBx - scR - 6, right: scBx + scR + 6, top: scBy - scR - 6, bottom: scBy + scR + 35 * verticalScale + 6 };
                        var clash = false;
                        for (var oi = 0; oi < occupied.length; oi++) {
                            var occ = occupied[oi];
                            if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                clash = true;
                                break;
                            }
                        }
                        if (clash) continue;
                        occupied.push(bRect);

                        // 1. Disque circulaire coloré (ombre portée + bord blanc épais)
                        frontsContext.save();
                        frontsContext.shadowColor = 'rgba(0, 0, 0, 0.88)';
                        frontsContext.shadowBlur = 16 / zoomFactor;
                        frontsContext.shadowOffsetX = 4 / zoomFactor;
                        frontsContext.shadowOffsetY = 4 / zoomFactor;

                        frontsContext.fillStyle = discColor;
                        frontsContext.strokeStyle = '#ffffff';
                        frontsContext.lineWidth = 6.0 / zoomFactor;

                        frontsContext.beginPath();
                        frontsContext.arc(bx, by, radius, 0, Math.PI * 2);
                        frontsContext.fill();
                        frontsContext.stroke();

                        // 2. Lettre D ou A majuscule blanche
                        frontsContext.shadowColor = 'transparent';
                        frontsContext.shadowBlur = 0;
                        frontsContext.shadowOffsetX = 0;
                        frontsContext.shadowOffsetY = 0;
                        frontsContext.fillStyle = '#ffffff';
                        frontsContext.font = '900 ' + Math.round(68 / zoomFactor) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                        frontsContext.textAlign = 'center';
                        frontsContext.textBaseline = 'middle';
                        frontsContext.fillText(badge.actionType, bx, by + 1.5 / zoomFactor);

                        // 3. Cartouche pression atmosphérique en hPa sous la pastille
                        if (badge.pressureText) {
                            var pillFont = '900 ' + Math.round(40 / zoomFactor) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                            frontsContext.font = pillFont;
                            var ptw = frontsContext.measureText(badge.pressureText).width;
                            var pbw = ptw + 34 / zoomFactor;
                            var pbh = Math.round(52 / zoomFactor);
                            var pby = by + radius + 32 / zoomFactor;

                            frontsContext.shadowColor = 'rgba(0, 0, 0, 0.82)';
                            frontsContext.shadowBlur = 12 / zoomFactor;
                            frontsContext.shadowOffsetX = 3.5 / zoomFactor;
                            frontsContext.shadowOffsetY = 3.5 / zoomFactor;

                            frontsContext.fillStyle = 'rgba(10, 14, 24, 0.96)';
                            frontsContext.strokeStyle = '#ffffff';
                            frontsContext.lineWidth = 3.5 / zoomFactor;

                            frontsContext.beginPath();
                            if (typeof frontsContext.roundRect === 'function') {
                                frontsContext.roundRect(bx - pbw / 2, pby - pbh / 2, pbw, pbh, 14 / zoomFactor);
                            } else {
                                frontsContext.rect(bx - pbw / 2, pby - pbh / 2, pbw, pbh);
                            }
                            frontsContext.fill();
                            frontsContext.stroke();

                            frontsContext.shadowColor = 'transparent';
                            frontsContext.shadowBlur = 0;
                            frontsContext.fillStyle = '#ffffff';
                            frontsContext.fillText(badge.pressureText, bx, pby + 2.5 / zoomFactor);
                        }
                        frontsContext.restore();
                    } else {
                        var text = badge.label;
                        var tw = frontsContext.measureText(text).width;
                        var padX = 18 / zoomFactor;
                        var padY = 11 / zoomFactor;
                        var bw = Math.max(160 / zoomFactor, tw + padX * 2);
                        var bh = fontSize + padY * 2;
                        var rad = 12 / zoomFactor;

                        // Protection bord d'écran : élimine les cartouches tronqués aux bords en zoom régional
                        var scBx = bx * horizontalScale + mapRect.x;
                        var scBy = by * verticalScale + mapRect.y;
                        var scBw = bw * horizontalScale;
                        var scBh = bh * verticalScale;
                        if (scBx - scBw / 2 < 8 || scBx + scBw / 2 > width - 8 || scBy - scBh / 2 < 8 || scBy + scBh / 2 > height - 8) {
                            continue;
                        }

                        // Protection anti-collision entre cartouches à l'écran
                        var bRect = { left: scBx - scBw / 2 - 4, right: scBx + scBw / 2 + 4, top: scBy - scBh / 2 - 4, bottom: scBy + scBh / 2 + 4 };
                        var clash = false;
                        for (var oi = 0; oi < occupied.length; oi++) {
                            var occ = occupied[oi];
                            if (bRect.left < occ.right && bRect.right > occ.left && bRect.top < occ.bottom && bRect.bottom > occ.top) {
                                clash = true;
                                break;
                            }
                        }
                        if (clash) continue;
                        occupied.push(bRect);

                        frontsContext.fillStyle = 'rgba(19, 23, 34, 0.94)';
                        frontsContext.strokeStyle = '#ffffff';
                        frontsContext.lineWidth = 2.5 / zoomFactor;

                        frontsContext.beginPath();
                        if (frontsContext.roundRect) frontsContext.roundRect(bx - bw / 2, by - bh / 2, bw, bh, rad);
                        else frontsContext.rect(bx - bw / 2, by - bh / 2, bw, bh);
                        frontsContext.fill();
                        frontsContext.stroke();

                        frontsContext.fillStyle = '#ffffff';
                        frontsContext.fillText(text, bx, by + 3.0 / zoomFactor);
                    }
                }
            }

            frontsContext.restore();
        }

        function scheduleRender() {
            if (renderFrame !== null) {
                return;
            }
            renderFrame = window.requestAnimationFrame(function () {
                renderFrame = null;
                var width = viewport.clientWidth;
                var height = viewport.clientHeight;
                if (!width || !height) {
                    return;
                }
                var pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
                drawWeather(width, height, pixelRatio);
                drawTvFronts(width, height, pixelRatio);
                drawVectors(width, height, pixelRatio);
                drawValues(width, height, pixelRatio);
                drawLabels(width, height, pixelRatio);
                checkCycloneAnimation();
            });
        }

        function mercator(latitude) {
            var radians = clamp(latitude, -85, 85) * Math.PI / 180;
            return Math.log(Math.tan(Math.PI / 4 + radians / 2));
        }

        function inverseMercator(value) {
            return (2 * Math.atan(Math.exp(value)) - Math.PI / 2) * 180 / Math.PI;
        }

        // ────────────────────────────────────────────────────────────────────
        // PROJECTION UNIQUE de la carte (raster 2200×1640) vers un viewport
        // de taille donnée. Tous les calques (WebGL, fallback 2D, vecteurs,
        // labels, probes, GIF, export) passent par cette fonction : ils sont
        // donc TOUJOURS parfaitement alignés, quel que soit le ratio écran.
        //
        //   - Mode « vue France » (scale ≤ 1.15) : cadrage intelligent sur le
        //     rectangle réellement couvert par le maillage (masque France).
        //     Les zones non maillées (Italie, mer, coins du trapèze AROME en
        //     Mercator) sont placées HORS du viewport : plus aucune grande
        //     zone « vide de maillage » à l'écran.
        //   - Mode zoomé (région/département) : le raster remplit le viewport
        //     en cover (le surplus est découpé, jamais de bandes, la France
        //     reste proportionnelle — jamais étirée), zoom/pan inclus.
        //
        // Retour : { x, y, w, h } en pixels CSS du viewport.
        // `t` (optionnel) : transformation à utiliser (défaut : transform
        // courant) — le GIF fige sa propre transformation pendant l'encodage.
        // Le header flotte AU-DESSUS de la carte (translucide) : la carte
        // remplit donc tout le viewport, sans zone réservée.
        // ────────────────────────────────────────────────────────────────────
        function isEuropeDomain() {
            if (!currentModel) return false;
            if (currentModel.indexOf('_france') !== -1 || isWorldDomain()) return false;
            return (currentModel === 'gfs' || currentModel === 'arpege' || currentModel === 'icon_eu' || currentModel === 'aifs' || currentModel === 'ifs');
        }

        function isWorldDomain(model) {
            var m = model || currentModel;
            if (!m) return false;
            var worldSuffixes = ['_antilles', '_ocean_indien', '_pacifique_ouest', '_pacifique_sud', '_pacifique_est', '_ocean_indien_nord', '_etats_unis'];
            for (var i = 0; i < worldSuffixes.length; i++) {
                if (m.indexOf(worldSuffixes[i]) !== -1) return true;
            }
            return false;
        }

        function computeMapRect(width, height, t) {
            t = t || transform;
            var isEurope = isEuropeDomain();
            var isWorld = isWorldDomain();

            if (isEurope || isWorld) {
                var natH = isWorld ? 1320.0 : 1640.0;
                var scale = Math.min(width / 2200.0, height / natH) * t.scale;
                return {
                    x: width / 2 + t.x - 1100.0 * scale,
                    y: height / 2 + t.y - (natH / 2.0) * scale,
                    w: 2200.0 * scale,
                    h: natH * scale
                };
            }

            var s = Math.max(width / 2200.0, height / 1640.0);

            if (t.scale <= 1.15) {
                // Vue France entière AROME : englobe TOUTE la France métropolitaine ET la Corse
                // avec marge de respiration en haut (header) et en bas (timeline d'échéances)
                var FX0 = 260;  // Ouest Bretagne
                var FX1 = 1860; // Est Corse / Alsace
                var FY0 = 110;  // Nord Dunkerque
                var FY1 = 1530; // Sud Bonifacio (Corse entièrement dégagée)
                var fw = FX1 - FX0; // 1600
                var fh = FY1 - FY0; // 1420
                var availH = Math.max(180, height - 150); // 70px timeline + 60px header + 20px marge
                var availW = Math.max(260, width - 40);
                var sFrance = Math.min(availW / (fw * 1.04), availH / (fh * 1.04));
                var cx = (FX0 + FX1) / 2; // 1060
                var cy = (FY0 + FY1) / 2; // 820
                var bboxRect = {
                    x: width / 2 - cx * sFrance,
                    y: height / 2 - cy * sFrance,
                    w: 2200.0 * sFrance,
                    h: 1640.0 * sFrance
                };
                if (t.scale <= 1.001) {
                    return bboxRect;
                }
                // Interpolation fluide entre vue France et zoom libre
                var coverScale = s * t.scale;
                var coverRect = {
                    x: width / 2 + t.x - 1100.0 * coverScale,
                    y: height / 2 + t.y - 820.0 * coverScale,
                    w: 2200.0 * coverScale,
                    h: 1640.0 * coverScale
                };
                var f = Math.max(0, Math.min(1, (t.scale - 1.001) / 0.149));
                return {
                    x: bboxRect.x + (coverRect.x - bboxRect.x) * f,
                    y: bboxRect.y + (coverRect.y - bboxRect.y) * f,
                    w: bboxRect.w + (coverRect.w - bboxRect.w) * f,
                    h: bboxRect.h + (coverRect.h - bboxRect.h) * f
                };
            }
            // Mode zoom/pan libre : cohérent avec changeZoom, pan et pinch
            var scale = s * t.scale;
            return {
                x: width / 2 + t.x - 1100.0 * scale,
                y: height / 2 + t.y - 820.0 * scale,
                w: 2200.0 * scale,
                h: 1640.0 * scale
            };
        }

        function visiblePlaces(width, height, bounds, northY, mercatorSpan, density) {
            if (transform.scale < 1.35 || !placeBuckets.size) {
                return places;
            }
            // Projection UNIQUE (computeMapRect) : même fenêtre que le raster.
            var mapRect = computeMapRect(width, height);
            var mapLeft = (0 - mapRect.x) / mapRect.w;
            var mapRight = (width - mapRect.x) / mapRect.w;
            var mapTop = (0 - mapRect.y) / mapRect.h;
            var mapBottom = (height - mapRect.y) / mapRect.h;
            var longitudeSpan = Number(bounds.east) - Number(bounds.west);
            var west = Number(bounds.west) + mapLeft * longitudeSpan;
            var east = Number(bounds.west) + mapRight * longitudeSpan;
            var north = inverseMercator(northY - mapTop * mercatorSpan);
            var south = inverseMercator(northY - mapBottom * mercatorSpan);
            var candidates = [];
            for (var latitude = Math.floor(south) - 1;
                    latitude <= Math.ceil(north) + 1; latitude += 1) {
                for (var longitude = Math.floor(west) - 1;
                        longitude <= Math.ceil(east) + 1; longitude += 1) {
                    var bucket = placeBuckets.get(latitude + '|' + longitude) || [];
                    for (var index = 0; index < bucket.length; index += 1) {
                        if (Number(bucket[index][1]) < density.population) {
                            continue;
                        }
                        candidates.push(bucket[index]);
                    }
                }
            }
            candidates.sort(function (first, second) {
                return Number(second[1]) - Number(first[1]);
            });
            return candidates;
        }

        function labelDensity() {
            var isEurope = isEuropeDomain();
            if (transform.scale < 1.35) {
                return isEurope ?
                    { population: 400000, maximum: 28, size: 12 } :
                    { population: 85000, maximum: 36, size: 12 };
            }
            if (transform.scale < 2.25) {
                return isEurope ?
                    { population: 100000, maximum: 50, size: 12 } :
                    { population: 40000, maximum: 55, size: 12 };
            }
            if (transform.scale < 3.75) {
                return { population: 15000, maximum: 75, size: 12 };
            }
            if (transform.scale < 6) {
                return { population: 5000, maximum: 110, size: 12 };
            }
            if (transform.scale < 8) {
                return { population: 2000, maximum: 140, size: 12 };
            }
            if (transform.scale < 16) {
                return { population: 300, maximum: 160, size: 13 };
            }
            if (transform.scale < 32) {
                return { population: 60, maximum: 150, size: 13 };
            }
            return { population: 5, maximum: 130, size: 13 };
        }

        function overlaps(rectangle, occupied) {
            for (var index = 0; index < occupied.length; index += 1) {
                var other = occupied[index];
                if (rectangle.left < other.right && rectangle.right > other.left &&
                        rectangle.top < other.bottom && rectangle.bottom > other.top) {
                    return true;
                }
            }
            return false;
        }

        function projectCoords(lat, lon) {
            if (manifest && manifest.bounds && manifest.bounds.projection === 'lambert') {
                var b = manifest.bounds;
                var r_lat1 = (Number(b.lat1) || 30.0) * Math.PI / 180;
                var r_lat2 = (Number(b.lat2) || 60.0) * Math.PI / 180;
                var r_lat0 = (Number(b.lat0) || 50.0) * Math.PI / 180;
                var r_lon0 = (Number(b.lon0) || -5.0) * Math.PI / 180;
                var xMin = Number(b.x_min) || -0.5902;
                var xMax = Number(b.x_max) || 0.5902;
                var yMin = Number(b.y_min) || -0.4200;
                var yMax = Number(b.y_max) || 0.4600;
                var n = Math.log(Math.cos(r_lat1) / Math.cos(r_lat2)) / Math.log(
                    Math.tan(Math.PI / 4 + r_lat2 / 2) / Math.tan(Math.PI / 4 + r_lat1 / 2)
                );
                var F = (Math.cos(r_lat1) * Math.pow(Math.tan(Math.PI / 4 + r_lat1 / 2), n)) / n;
                var rho0 = F / Math.pow(Math.tan(Math.PI / 4 + r_lat0 / 2), n);
                var r_lat = lat * Math.PI / 180;
                var r_lon = lon * Math.PI / 180;
                var rho = F / Math.pow(Math.tan(Math.PI / 4 + r_lat / 2), n);
                var theta = n * (r_lon - r_lon0);
                var x = rho * Math.sin(theta);
                var y = rho0 - rho * Math.cos(theta);
                var u = (x - xMin) / (xMax - xMin);
                var v = (yMax - y) / (yMax - yMin);
                return { u: u, v: v };
            }
            var bounds = manifest && manifest.bounds ? manifest.bounds : { south: 39.5, west: -8.5, north: 52.5, east: 13.5 };
            var ny = mercator(Number(bounds.north));
            var sy = mercator(Number(bounds.south));
            var bWest = Number(bounds.west);
            var bEast = Number(bounds.east);
            var pLon = (bEast > 180 && lon < 0) ? (lon + 360) : lon;
            var u = (pLon - bWest) / (bEast - bWest);
            var v = (ny - mercator(lat)) / (ny - sy);
            return { u: u, v: v };
        }

        function getStormCategoryColor(cat) {
            if (!cat) return '#38bdf8';
            var c = String(cat).toLowerCase();
            if (c.indexOf('catégorie 5') !== -1 || c.indexOf('cat. 5') !== -1 || c === 'h5') return '#c084fc';
            if (c.indexOf('catégorie 4') !== -1 || c.indexOf('cat. 4') !== -1 || c === 'h4') return '#ef4444';
            if (c.indexOf('catégorie 3') !== -1 || c.indexOf('cat. 3') !== -1 || c === 'h3') return '#f87171';
            if (c.indexOf('catégorie 2') !== -1 || c.indexOf('cat. 2') !== -1 || c === 'h2') return '#fb923c';
            if (c.indexOf('catégorie 1') !== -1 || c.indexOf('cat. 1') !== -1 || c === 'h1') return '#facc15';
            if (c.indexOf('tempête') !== -1 || c.indexOf('tropical storm') !== -1 || c === 'ts') return '#34d399';
            if (c.indexOf('invest') !== -1) return '#f59e0b';
            return '#38bdf8';
        }

        function getCleanStormName(storm, toUpper) {
            if (!storm) return toUpper ? 'CYCLONE' : 'Cyclone';
            var raw = (typeof storm === 'string') ? storm : (storm.name || 'Cyclone');
            var n = String(raw).trim();
            // Supprimer les préfixes techniques sur la carte, bandeau et modale (HU, TS, TD, TY, STY, STS, TC, PTC)
            n = n.replace(/^(HU|TS|TD|TY|STY|STS|TC|PTC)\s+/i, '').trim();
            if (!n) n = 'Cyclone';
            return toUpper ? n.toUpperCase() : n;
        }

        var cycloneAnimFrame = null;
        function hasAnyVisibleStorm() {
            if (!cyclonesVisible || !activeCyclonesData || !activeCyclonesData.length || !manifest || !manifest.bounds) {
                return false;
            }
            var vw = viewport ? viewport.clientWidth : 0;
            var vh = viewport ? viewport.clientHeight : 0;
            if (!vw || !vh) return false;
            var mapRect = computeMapRect(vw, vh);
            for (var i = 0; i < activeCyclonesData.length; i++) {
                var s = activeCyclonesData[i];
                if (!isStormVisible(s)) continue;
                var sLat = Number(s.lat !== undefined ? s.lat : s.latitude);
                var sLon = Number(s.lon !== undefined ? s.lon : s.longitude);
                if (!Number.isFinite(sLat) || !Number.isFinite(sLon)) continue;
                var pt = projectCoords(sLat, sLon);
                if (pt.u < -0.4 || pt.u > 1.4 || pt.v < -0.4 || pt.v > 1.4) continue;
                var px = mapRect.x + pt.u * mapRect.w;
                var py = mapRect.y + pt.v * mapRect.h;
                if (px >= -250 && px <= vw + 250 && py >= -250 && py <= vh + 250) {
                    return true;
                }
            }
            return false;
        }

        function checkCycloneAnimation() {
            if (cycloneAnimFrame) {
                if (!hasAnyVisibleStorm() || document.hidden) {
                    window.cancelAnimationFrame(cycloneAnimFrame);
                    cycloneAnimFrame = null;
                }
                return;
            }
            if (document.hidden || !hasAnyVisibleStorm()) {
                return;
            }

            var lastTime = 0;
            function animStep(timestamp) {
                cycloneAnimFrame = null;
                if (document.hidden || !hasAnyVisibleStorm()) {
                    return;
                }
                if (timestamp - lastTime >= 40) {
                    lastTime = timestamp;
                    var pr = Math.min(window.devicePixelRatio || 1, 2);
                    drawLabels(viewport.clientWidth, viewport.clientHeight, pr);
                }
                cycloneAnimFrame = window.requestAnimationFrame(animStep);
            }
            cycloneAnimFrame = window.requestAnimationFrame(animStep);
        }

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', function () {
                if (document.hidden) {
                    if (cycloneAnimFrame) {
                        window.cancelAnimationFrame(cycloneAnimFrame);
                        cycloneAnimFrame = null;
                    }
                } else {
                    checkCycloneAnimation();
                }
            });
        }

        function drawCycloneOverlays(ctx, mapRect, width, height, isExport, occupied) {
            if (!cyclonesVisible || !activeCyclonesData || !activeCyclonesData.length || !manifest || !manifest.bounds) {
                return;
            }
            var sf = isExport ? Math.max(1.0, Math.min(mapRect.w / 1400.0, 2.2)) : 1.0;
            var t = Date.now() / 1000;
            var pulse = isExport ? 0.5 : ((Math.sin(t * 3.5) + 1) / 2);

            ctx.save();
            ctx.beginPath();
            ctx.rect(mapRect.x, mapRect.y, mapRect.w, mapRect.h);
            ctx.clip();

            for (var si = 0; si < activeCyclonesData.length; si++) {
                var storm = activeCyclonesData[si];
                if (!isStormVisible(storm)) continue;
                var sLat = Number(storm.lat !== undefined ? storm.lat : storm.latitude);
                var sLon = Number(storm.lon !== undefined ? storm.lon : storm.longitude);
                if (!Number.isFinite(sLat) || !Number.isFinite(sLon)) continue;

                var cProj = projectCoords(sLat, sLon);
                if (cProj.u < -0.4 || cProj.u > 1.4 || cProj.v < -0.4 || cProj.v > 1.4) {
                    continue;
                }

                var cx = mapRect.x + cProj.u * mapRect.w;
                var cy = mapRect.y + cProj.v * mapRect.h;
                var catColor = getStormCategoryColor(storm.category);

                // 1. CÔNE D'INCERTITUDE OFFICIEL (NHC / JTWC) — Style Broadcast Haute Lisibilité
                if (cycloneConeVisible && storm.cone_polygon && storm.cone_polygon.length > 2) {
                    ctx.save();
                    ctx.beginPath();
                    var started = false;
                    var prevLon = null;
                    for (var ci = 0; ci < storm.cone_polygon.length; ci++) {
                        var cLon = storm.cone_polygon[ci][0];
                        var cLat = storm.cone_polygon[ci][1];
                        if (prevLon !== null && Math.abs(cLon - prevLon) > 180) {
                            continue;
                        }
                        prevLon = cLon;
                        var cPt = projectCoords(cLat, cLon);
                        var cpx = mapRect.x + cPt.u * mapRect.w;
                        var cpy = mapRect.y + cPt.v * mapRect.h;
                        if (!started) {
                            ctx.moveTo(cpx, cpy);
                            started = true;
                        } else {
                            ctx.lineTo(cpx, cpy);
                        }
                    }
                    if (started) {
                        ctx.closePath();
                        // Remplissage avec ombre portée pour détachement net sur fond rouge
                        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
                        ctx.shadowBlur = 10 * sf;
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
                        ctx.fill();
                        ctx.shadowBlur = 0;

                        // Double passe de contour : Passe 1 Casing noir profond, Passe 2 Blanc tireté
                        ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
                        ctx.lineWidth = 3.8 * sf;
                        ctx.stroke();

                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 2.0 * sf;
                        ctx.setLineDash([7 * sf, 5 * sf]);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                    ctx.restore();
                }

                // 2. TRAJECTOIRE PASSÉE (BEST TRACK HISTORIQUE) — Double passe Casing anti-fond rouge
                if (cycloneTracksVisible && storm.past_track && storm.past_track.length > 1) {
                    ctx.save();
                    ctx.beginPath();
                    var pStarted = false;
                    var pPrevLon = null;
                    for (var pi = 0; pi < storm.past_track.length; pi++) {
                        var pLon = storm.past_track[pi][0];
                        var pLat = storm.past_track[pi][1];
                        if (pPrevLon !== null && Math.abs(pLon - pPrevLon) > 180) continue;
                        pPrevLon = pLon;
                        var pPt = projectCoords(pLat, pLon);
                        var ppx = mapRect.x + pPt.u * mapRect.w;
                        var ppy = mapRect.y + pPt.v * mapRect.h;
                        if (!pStarted) {
                            ctx.moveTo(ppx, ppy);
                            pStarted = true;
                        } else {
                            ctx.lineTo(ppx, ppy);
                        }
                    }
                    if (pStarted) {
                        ctx.lineTo(cx, cy);
                        // Passe 1 : Casing noir profond pour contraste absolu sur cartes rouges
                        ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
                        ctx.lineWidth = 5.0 * sf;
                        ctx.stroke();

                        // Passe 2 : Ligne rouge vif
                        ctx.strokeStyle = '#ff2b56';
                        ctx.lineWidth = 2.5 * sf;
                        ctx.setLineDash([]);
                        ctx.stroke();

                        for (var pj = 0; pj < storm.past_track.length; pj += 4) {
                            var pjPt = projectCoords(storm.past_track[pj][1], storm.past_track[pj][0]);
                            var pjX = mapRect.x + pjPt.u * mapRect.w;
                            var pjY = mapRect.y + pjPt.v * mapRect.h;
                            // Cercles concentriques : noir extérieur, blanc intermédiaire, rouge centre
                            ctx.beginPath();
                            ctx.arc(pjX, pjY, 4.4 * sf, 0, Math.PI * 2);
                            ctx.fillStyle = 'rgba(0, 0, 0, 0.95)';
                            ctx.fill();

                            ctx.beginPath();
                            ctx.arc(pjX, pjY, 3.2 * sf, 0, Math.PI * 2);
                            ctx.fillStyle = '#ffffff';
                            ctx.fill();

                            ctx.beginPath();
                            ctx.arc(pjX, pjY, 2.0 * sf, 0, Math.PI * 2);
                            ctx.fillStyle = '#ff2b56';
                            ctx.fill();
                        }
                    }
                    ctx.restore();
                }

                // 3. TRAJECTOIRE PRÉVISIONNELLE & JALONS D'INTENSITÉ (12h-120h)
                if (cycloneTracksVisible && storm.forecast_track && storm.forecast_track.length > 0) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    var fPrevLon = sLon;
                    var validFcstPoints = [];

                    for (var fi = 0; fi < storm.forecast_track.length; fi++) {
                        var f = storm.forecast_track[fi];
                        if (!Number.isFinite(f.lat) || !Number.isFinite(f.lon)) continue;
                        if (f.lead_hours === 0 && Math.abs(f.lat - sLat) < 0.2 && Math.abs(f.lon - sLon) < 0.2) {
                            continue;
                        }
                        if (Math.abs(f.lon - fPrevLon) > 180) continue;
                        fPrevLon = f.lon;
                        var fPt = projectCoords(f.lat, f.lon);
                        var fpx = mapRect.x + fPt.u * mapRect.w;
                        var fpy = mapRect.y + fPt.v * mapRect.h;
                        ctx.lineTo(fpx, fpy);
                        validFcstPoints.push({ f: f, x: fpx, y: fpy });
                    }
                    // Passe 1 : Casing noir solide
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
                    ctx.lineWidth = 5.2 * sf;
                    ctx.stroke();

                    // Passe 2 : Ligne cyan néon tiretée
                    ctx.strokeStyle = '#00f2fe';
                    ctx.lineWidth = 2.6 * sf;
                    ctx.setLineDash([6 * sf, 4 * sf]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    for (var vi = 0; vi < validFcstPoints.length; vi++) {
                        var vp = validFcstPoints[vi];
                        var vf = vp.f;
                        var vCol = getStormCategoryColor(vf.cat_short);

                        // Point avec double cerne (noir + blanc)
                        ctx.beginPath();
                        ctx.arc(vp.x, vp.y, 6.0 * sf, 0, Math.PI * 2);
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.95)';
                        ctx.fill();

                        ctx.beginPath();
                        ctx.arc(vp.x, vp.y, 4.5 * sf, 0, Math.PI * 2);
                        ctx.fillStyle = vCol;
                        ctx.fill();
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 1.6 * sf;
                        ctx.stroke();

                        var isKey = (vf.lead_hours % 24 === 0) || (validFcstPoints.length <= 4) || (vi === validFcstPoints.length - 1);
                        if (isKey && vf.lead_hours > 0) {
                            var lbl = '+' + vf.lead_hours + 'h (' + (vf.cat_short || 'TS') + ')';
                            ctx.font = 'bold ' + Math.round(10.5 * sf) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                            var tw = ctx.measureText(lbl).width;
                            var bx = vp.x + 8 * sf;
                            var by = vp.y - 8 * sf;
                            var bw = tw + 10 * sf;
                            var bh = 17 * sf;

                            ctx.save();
                            ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
                            ctx.shadowBlur = 6 * sf;
                            ctx.fillStyle = 'rgba(6, 11, 24, 0.96)';
                            ctx.beginPath();
                            if (typeof ctx.roundRect === 'function') {
                                ctx.roundRect(bx, by - bh / 2, bw, bh, 4 * sf);
                            } else {
                                ctx.rect(bx, by - bh / 2, bw, bh);
                            }
                            ctx.fill();
                            ctx.shadowBlur = 0;
                            ctx.strokeStyle = vCol;
                            ctx.lineWidth = 1.5 * sf;
                            ctx.stroke();

                            ctx.fillStyle = '#ffffff';
                            ctx.textAlign = 'left';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(lbl, bx + 5 * sf, by);
                            ctx.restore();
                        }
                    }
                    ctx.restore();
                }

                // 4. MARQUEUR VISUEL PULSANT & SYMBOLE TOURNANT 🌀
                ctx.save();
                ctx.beginPath();
                var rOuter = (18 + pulse * 14) * sf;
                ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
                ctx.fillStyle = catColor;
                ctx.globalAlpha = 0.18 * (1 - pulse);
                ctx.fill();
                ctx.strokeStyle = catColor;
                ctx.lineWidth = 1.6 * sf;
                ctx.globalAlpha = 0.45 * (1 - pulse);
                ctx.stroke();

                ctx.beginPath();
                var rMid = (10 + pulse * 7) * sf;
                ctx.arc(cx, cy, rMid, 0, Math.PI * 2);
                ctx.fillStyle = catColor;
                ctx.globalAlpha = 0.28 * (1 - pulse * 0.4);
                ctx.fill();
                ctx.strokeStyle = catColor;
                ctx.lineWidth = 1.6 * sf;
                ctx.globalAlpha = 0.75;
                ctx.stroke();

                ctx.globalAlpha = 1.0;
                ctx.beginPath();
                ctx.arc(cx, cy, 6 * sf, 0, Math.PI * 2);
                ctx.fillStyle = catColor;
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2 * sf;
                ctx.stroke();

                if (storm.type === 'cyclone') {
                    ctx.save();
                    ctx.translate(cx, cy);
                    var rotAngle = isExport ? 0 : -(t * 2.6);
                    ctx.rotate(rotAngle);
                    ctx.font = Math.round(20 * sf) + 'px Arial, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('🌀', 0, 0);
                    ctx.restore();
                }
                ctx.restore();

                // 5. VALEUR MINIMALE ABSOLUE DE PRESSION (AU-DESSUS DE L'ŒIL - UNIQUEMENT EN MODE DÉTAILS)
                if (cycloneLabelMode === 'full' && storm.pressure_hpa && storm.pressure_hpa < 1015) {
                    ctx.save();
                    var pTxt = 'L · ' + storm.pressure_hpa + ' hPa';
                    ctx.font = 'bold ' + Math.round(11 * sf) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                    var ptw = ctx.measureText(pTxt).width;
                    var pbx = cx - (ptw + 14 * sf) / 2;
                    var pby = cy - 25 * sf;
                    var pbw = ptw + 14 * sf;
                    var pbh = 17 * sf;

                    var pColor = storm.pressure_hpa < 925 ? '#a855f7' : (storm.pressure_hpa < 950 ? '#dc2626' : (storm.pressure_hpa < 980 ? '#ea580c' : '#0284c7'));
                    ctx.save();
                    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
                    ctx.shadowBlur = 6 * sf;
                    ctx.fillStyle = pColor;
                    ctx.beginPath();
                    if (typeof ctx.roundRect === 'function') {
                        ctx.roundRect(pbx, pby - pbh / 2, pbw, pbh, 8 * sf);
                    } else {
                        ctx.rect(pbx, pby - pbh / 2, pbw, pbh);
                    }
                    ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.4 * sf;
                    ctx.stroke();

                    ctx.fillStyle = '#ffffff';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(pTxt, cx, pby);
                    ctx.restore();
                    ctx.restore();
                }

                // 6. CARTOUCHE NOM DIRECTEMENT SOUS LE CYCLONE (MODE NOM SEUL OU DÉTAILS)
                if (cycloneLabelMode === 'name_only') {
                    // MODE NOM SEUL (Grand format épuré, idéal téléchargement et diffusion)
                    ctx.save();
                    var nameOnlyText = (storm.type === 'cyclone' ? '🌀 ' : '⚠️ ') + getCleanStormName(storm, true);
                    var nameFontSize = Math.round(18 * sf);
                    ctx.font = '900 ' + nameFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
                    var nameWidth = ctx.measureText(nameOnlyText).width;

                    var padX = 14 * sf;
                    var padY = 7 * sf;
                    var cardW = nameWidth + padX * 2;
                    var cardH = nameFontSize + padY * 2;
                    var cardX = cx - cardW / 2;
                    var cardY = cy + 22 * sf;

                    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
                    ctx.shadowBlur = 10 * sf;

                    // Pointeur reliant le centre du cyclone au cartouche
                    ctx.beginPath();
                    ctx.moveTo(cx, cy + 13 * sf);
                    ctx.lineTo(cx - 7 * sf, cardY);
                    ctx.lineTo(cx + 7 * sf, cardY);
                    ctx.closePath();
                    ctx.fillStyle = 'rgba(6, 11, 24, 0.96)';
                    ctx.fill();
                    ctx.strokeStyle = catColor;
                    ctx.lineWidth = 1.6 * sf;
                    ctx.stroke();

                    // Fond rectangulaire arrondi
                    ctx.beginPath();
                    if (typeof ctx.roundRect === 'function') {
                        ctx.roundRect(cardX, cardY, cardW, cardH, 8 * sf);
                    } else {
                        ctx.rect(cardX, cardY, cardW, cardH);
                    }
                    ctx.fillStyle = 'rgba(6, 11, 24, 0.96)';
                    ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.strokeStyle = catColor;
                    ctx.lineWidth = 2.0 * sf;
                    ctx.stroke();

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.font = '900 ' + nameFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(nameOnlyText, cx, cardY + cardH / 2);

                    ctx.restore();

                    if (occupied && Array.isArray(occupied)) {
                        occupied.push({
                            left: cardX - 4,
                            right: cardX + cardW + 4,
                            top: cy - 20 * sf,
                            bottom: cardY + cardH + 4
                        });
                    }
                } else if (cycloneLabelMode === 'full') {
                    // MODE DÉTAILS COMPLETS (Titre + vents/pression/déplacement)
                    ctx.save();
                    var titleText = (storm.type === 'cyclone' ? '🌀 ' : '⚠️ ') + getCleanStormName(storm, true) + (storm.category ? ' · ' + storm.category : '');
                    var subtitleText = '💨 ' + (storm.wind_kmh || '--') + ' km/h  ·  ⏱️ ' + (storm.pressure_hpa ? storm.pressure_hpa + ' hPa' : '--');
                    if (storm.movement) {
                        subtitleText += '  ·  ' + storm.movement;
                    }

                    ctx.font = 'bold ' + Math.round(12 * sf) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                    var titleWidth = ctx.measureText(titleText).width;

                    ctx.font = '600 ' + Math.round(10.5 * sf) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                    var subWidth = ctx.measureText(subtitleText).width;

                    var cardW = Math.max(titleWidth, subWidth) + 24 * sf;
                    var cardH = 38 * sf;
                    var cardX = cx - cardW / 2;
                    var cardY = cy + 24 * sf;

                    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
                    ctx.shadowBlur = 10 * sf;

                    ctx.beginPath();
                    ctx.moveTo(cx, cy + 14 * sf);
                    ctx.lineTo(cx - 7 * sf, cardY);
                    ctx.lineTo(cx + 7 * sf, cardY);
                    ctx.closePath();
                    ctx.fillStyle = 'rgba(6, 11, 24, 0.96)';
                    ctx.fill();
                    ctx.strokeStyle = catColor;
                    ctx.lineWidth = 1.4 * sf;
                    ctx.stroke();

                    ctx.beginPath();
                    if (typeof ctx.roundRect === 'function') {
                        ctx.roundRect(cardX, cardY, cardW, cardH, 7 * sf);
                    } else {
                        ctx.rect(cardX, cardY, cardW, cardH);
                    }
                    ctx.fillStyle = 'rgba(6, 11, 24, 0.96)';
                    ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.strokeStyle = catColor;
                    ctx.lineWidth = 1.6 * sf;
                    ctx.stroke();

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.font = 'bold ' + Math.round(12 * sf) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(titleText, cx, cardY + 12 * sf);

                    ctx.font = '600 ' + Math.round(10.5 * sf) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                    ctx.fillStyle = '#38bdf8';
                    ctx.fillText(subtitleText, cx, cardY + 26 * sf);

                    ctx.restore();

                    if (occupied && Array.isArray(occupied)) {
                        occupied.push({
                            left: cardX - 4,
                            right: cardX + cardW + 4,
                            top: cy - 35 * sf,
                            bottom: cardY + cardH + 4
                        });
                    }
                }
            }

            ctx.restore();
        }

        // ponytail: Hit-testing précis des cyclones et phénomènes sur la carte pour masquage direct au clic
        function findHitStorm(clientX, clientY) {
            if (!cyclonesVisible || !activeCyclonesData || !activeCyclonesData.length || !manifest || !manifest.bounds || !viewport) {
                return null;
            }
            var box = viewport.getBoundingClientRect();
            var px = clientX - box.left;
            var py = clientY - box.top;
            if (px < 0 || px > box.width || py < 0 || py > box.height) {
                return null;
            }

            var mapRect = computeMapRect(viewport.clientWidth, viewport.clientHeight);
            var sf = 1.0;
            var bestStorm = null;
            var bestDist = 999999;

            for (var i = 0; i < activeCyclonesData.length; i++) {
                var storm = activeCyclonesData[i];
                if (!isStormVisible(storm)) continue;

                var sLat = Number(storm.lat !== undefined ? storm.lat : storm.latitude);
                var sLon = Number(storm.lon !== undefined ? storm.lon : storm.longitude);
                if (!Number.isFinite(sLat) || !Number.isFinite(sLon)) continue;

                var cProj = projectCoords(sLat, sLon);
                if (cProj.u < -0.2 || cProj.u > 1.2 || cProj.v < -0.2 || cProj.v > 1.2) continue;

                var cx = mapRect.x + cProj.u * mapRect.w;
                var cy = mapRect.y + cProj.v * mapRect.h;

                // 1. Clic sur le marqueur central / symbole tournant 🌀 (rayon généreux ~40px)
                var distCenter = Math.hypot(px - cx, py - cy);
                if (distCenter <= 40 * sf) {
                    if (distCenter < bestDist) {
                        bestDist = distCenter;
                        bestStorm = storm;
                    }
                    continue;
                }

                // 2. Clic sur le cartouche de nom (sous le centre)
                var nameOnlyText = (storm.type === 'cyclone' ? '🌀 ' : '⚠️ ') + getCleanStormName(storm, true);
                var approxCardW = Math.max(120, nameOnlyText.length * 11 + 35) * sf;
                var cardH = 38 * sf;
                var cardX = cx - approxCardW / 2;
                var cardY = cy + 18 * sf;

                if (px >= cardX - 8 && px <= cardX + approxCardW + 8 && py >= cardY - 6 && py <= cardY + cardH + 10) {
                    var distCard = Math.hypot(px - cx, py - (cardY + cardH / 2));
                    if (distCard < bestDist) {
                        bestDist = distCard;
                        bestStorm = storm;
                    }
                    continue;
                }

                // 3. Clic sur le cartouche de pression (au-dessus du centre)
                if (cycloneLabelMode === 'full' && Math.abs(px - cx) <= 60 * sf && py >= cy - 42 * sf && py <= cy) {
                    var distP = Math.hypot(px - cx, py - (cy - 20 * sf));
                    if (distP < bestDist) {
                        bestDist = distP;
                        bestStorm = storm;
                    }
                    continue;
                }
            }
            return bestStorm;
        }

        function drawLabels(width, height, pixelRatio) {
            if (!labelsContext || !manifest) {
                return;
            }
            resizeCanvas(labelsCanvas, width, height, pixelRatio);
            labelsContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            labelsContext.clearRect(0, 0, width, height);

            var labelRect = computeMapRect(width, height);
            var occupied = [];

            // 🌀 CYCLONES & TYPHONS OVERLAYS (Cône NHC/JTWC, trajectoires, marqueur pulsant, badge et creux de pression)
            if (activeCyclonesData && activeCyclonesData.length && manifest.bounds) {
                drawCycloneOverlays(labelsContext, labelRect, width, height, false, occupied);
            }

            if (!citiesVisible || valuesVisible || !places.length || !manifest.bounds) {
                return;
            }

            var bounds = manifest.bounds;
            var isLambert = bounds && bounds.projection === 'lambert';
            var northY = 0, southY = 0, mercatorSpan = 0;
            if (!isLambert) {
                northY = mercator(Number(bounds.north));
                southY = mercator(Number(bounds.south));
                mercatorSpan = northY - southY;
                var longitudeSpan = Number(bounds.east) - Number(bounds.west);
                if (!longitudeSpan || !mercatorSpan) {
                    return;
                }
            }

            var density = labelDensity();
            var candidates = isLambert ? places : visiblePlaces(
                width,
                height,
                bounds,
                northY,
                mercatorSpan,
                density
            );
            var drawn = 0;
            labelsContext.save();
            labelsContext.beginPath();
            labelsContext.rect(labelRect.x, labelRect.y, labelRect.w, labelRect.h);
            labelsContext.clip();
            labelsContext.font = '700 ' + density.size + 'px Arial, sans-serif';
            labelsContext.textAlign = 'center';
            labelsContext.textBaseline = 'middle';
            labelsContext.lineJoin = 'round';
            labelsContext.strokeStyle = 'rgba(8, 19, 28, .94)';
            labelsContext.fillStyle = '#ffffff';
            labelsContext.lineWidth = density.size >= 12 ? 3.5 : 3;

            for (var index = 0; index < candidates.length; index += 1) {
                var place = candidates[index];
                if (!Array.isArray(place) || place.length < 4) {
                    continue;
                }
                if (Number(place[1]) < density.population) {
                    break;
                }
                var coords = projectCoords(Number(place[2]), Number(place[3]));
                var screenX = labelRect.x + coords.u * labelRect.w;
                var screenY = labelRect.y + coords.v * labelRect.h;
                if (screenX < -80 || screenX > width + 80 ||
                        screenY < -15 || screenY > height + 15) {
                    continue;
                }
                var text = String(place[0]);
                var textWidth = labelsContext.measureText(text).width;
                var rectangle = {
                    left: screenX - textWidth / 2 - 4,
                    right: screenX + textWidth / 2 + 4,
                    top: screenY - density.size / 2 - 3,
                    bottom: screenY + density.size / 2 + 3
                };
                if (overlaps(rectangle, occupied)) {
                    continue;
                }
                occupied.push(rectangle);
                labelsContext.strokeText(text, screenX, screenY);
                labelsContext.fillText(text, screenX, screenY);
                drawn += 1;
                if (drawn >= density.maximum) {
                    break;
                }
            }
            labelsContext.restore();
        }

        function getValueColour(val, layerKey) {
            var lk = String(layerKey || '').toLowerCase();
            if (lk.indexOf('temperature') !== -1 || lk.indexOf('temp') !== -1 || lk === 'point_rosee' || lk === 't2m') {
                if (val >= 40) return '#ff2a6d'; // Canicule extrême (fuchsia)
                if (val >= 35) return '#ff7b00'; // Très forte chaleur (orange vif)
                if (val >= 30) return '#ffea00'; // Forte chaleur (jaune d'or dès 30°C)
                if (val <= 0)  return '#70d6ff'; // Gelées (cyan éclatant)
                return '#ffffff';
            }
            if (lk.indexOf('vent') !== -1 || lk.indexOf('rafale') !== -1 || lk.indexOf('wind') !== -1 || lk.indexOf('gust') !== -1) {
                if (val >= 120) return '#ff2a6d'; // Tempête violente
                if (val >= 105) return '#ff7b00'; // Tempête
                if (val >= 90)  return '#ffea00'; // Fort coup de vent (dès 90 km/h)
                return '#ffffff';
            }
            if (lk.indexOf('pluie') !== -1 || lk.indexOf('precip') !== -1) {
                if (lk === 'pluie_1h') {
                    if (val >= 30) return '#ff2a6d'; // Pluies diluviennes
                    if (val >= 20) return '#ff7b00'; // Très fortes pluies
                    if (val >= 10) return '#ffea00'; // Pluies soutenues (dès 10 mm/h)
                    return '#ffffff';
                }
                if (val >= 80) return '#ff2a6d'; // Cumul exceptionnel
                if (val >= 50) return '#ff7b00'; // Fort cumul
                if (val >= 20) return '#ffea00'; // Cumul notable (dès 20 mm)
                return '#ffffff';
            }
            if (layerKey === 'neige' || layerKey === 'neige_au_sol') {
                if (val >= 50) return '#ff2a6d';
                if (val >= 20) return '#ff7b00';
                if (val >= 5)  return '#70d6ff';
                return '#ffffff';
            }
            if (layerKey === 'mucape') {
                if (val >= 1500) return '#ff2a6d'; // Orages violents
                if (val >= 800)  return '#ffea00'; // Risque orageux
                return '#ffffff';
            }
            if (layerKey === 'vagues' || layerKey === 'houle') {
                if (val >= 8) return '#ff2a6d'; // Mer très grosse / tempête
                if (val >= 5) return '#ff7b00'; // Grosse mer
                if (val >= 3) return '#ffea00'; // Forte mer
                return '#70d6ff';
            }
            if (layerKey === 'periode_vagues' || layerKey === 'periode') {
                if (val >= 16) return '#ff2a6d'; // Houle très longue / énergétique
                if (val >= 12) return '#ff7b00'; // Longue houle
                if (val >= 8)  return '#ffea00'; // Houle moyenne
                return '#70d6ff';
            }
            return '#ffffff';
        }

        function drawValues(width, height, pixelRatio) {
            if (!valuesContext || !valuesCanvas) return;
            resizeCanvas(valuesCanvas, width, height, pixelRatio);
            valuesContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            valuesContext.clearRect(0, 0, width, height);
            if (!valuesVisible || !manifest || !currentLayer || (!manifest.layers[currentLayer] && !isPeriodMode) || (!samplerReady && !currentProbe)) {
                return;
            }

            var layer = (manifest.layers && manifest.layers[currentLayer]) || (window.WEATHER_PALETTES && window.WEATHER_PALETTES[currentLayer]);
            var mapRect = computeMapRect(width, height);
            var isEurope = isEuropeDomain();
            // Pas de la grille dense et équilibré identique à AROME HD
            var stepPx = isEurope ?
                (transform.scale < 1.35 ? 44 : (transform.scale < 2.5 ? 38 : 34)) :
                (transform.scale < 1.35 ? 36 : (transform.scale < 2.5 ? 34 : 32));
            var fontSize = isEurope ?
                (transform.scale < 1.35 ? 9.5 : 11.0) :
                (transform.scale < 1.35 ? 10.0 : 11.5);
            valuesContext.font = '800 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            valuesContext.textAlign = 'center';
            valuesContext.textBaseline = 'middle';
            valuesContext.lineJoin = 'round';

            for (var y = stepPx / 2; y < height; y += stepPx) {
                var v = (y - mapRect.y) / mapRect.h;
                if (v < 0 || v > 1) continue;
                for (var x = stepPx / 2; x < width; x += stepPx) {
                    var u = (x - mapRect.x) / mapRect.w;
                    if (u < 0 || u > 1) continue;

                    // Exclusion totale des valeurs en mer (ne garder que les terres)
                    if (!isLand(u, v)) continue;

                    var val = sampleProbe(currentProbe, u, v);
                    if (val === null) val = samplePalette(u, v, layer);
                    if (val === null || !Number.isFinite(val)) continue;

                    // Filtre d'exclusion pour pluie / neige / orages : ne pas afficher si 0
                    if ((currentLayer === 'pluie_1h' || currentLayer === 'pluie_cumul' || currentLayer === 'neige' || currentLayer === 'equivalent_eau_neige') && val < 0.2) {
                        continue;
                    }
                    if (currentLayer === 'mucape' && val < 40) continue;
                    if (currentLayer === 'graupel' && val < 0.1) continue;

                    var strVal = '';
                    if (currentLayer === 'pluie_1h' || currentLayer === 'pluie_cumul') {
                        strVal = val < 10 ? val.toFixed(1) : String(Math.round(val));
                    } else {
                        strVal = String(Math.round(val));
                    }

                    valuesContext.strokeStyle = 'rgba(10, 15, 25, 0.95)';
                    valuesContext.lineWidth = 2.4;
                    valuesContext.strokeText(strVal, x, y);
                    valuesContext.fillStyle = getValueColour(val, currentLayer);
                    valuesContext.fillText(strVal, x, y);
                }
            }
        }

        function loadPlaces() {
            if (!manifest || !manifest.places) {
                return Promise.resolve();
            }
            return fetchJson(versioned(manifest.places))
                .then(function (payload) {
                    places = payload && Array.isArray(payload.places) ?
                        payload.places : [];
                    placeBuckets = new Map();
                    places.forEach(function (place) {
                        if (!Array.isArray(place) || place.length < 4) {
                            return;
                        }
                        var key = Math.floor(Number(place[2])) + '|' +
                            Math.floor(Number(place[3]));
                        if (!placeBuckets.has(key)) {
                            placeBuckets.set(key, []);
                        }
                        placeBuckets.get(key).push(place);
                    });
                    scheduleRender();
                })
                .catch(function (error) {
                    console.warn('Villes non chargées (' +
                        (manifest && manifest.places) + ') :', error);
                    places = [];
                    placeBuckets = new Map();
                });
        }

        function applyTransform() {
            if (!viewport) return;
            var w = viewport.clientWidth;
            var h = viewport.clientHeight;
            var isEurope = isEuropeDomain();
            var isWorld = isWorldDomain();
            var natH = isWorld ? 1320.0 : 1640.0;
            var s = (isEurope || isWorld) ? Math.min(w / 2200.0, h / natH) : Math.max(w / 2200.0, h / 1640.0);
            var totalScale = s * transform.scale;
            var rasterW = 2200.0 * totalScale;
            var rasterH = natH * totalScale;
            // Déplacement libre à la souris (pan) avec limites souples
            var maxX = Math.max(w * 0.9, (rasterW - w) / 2 + w * 0.6);
            var maxY = Math.max(h * 0.9, (rasterH - h) / 2 + h * 0.6);
            transform.x = Math.max(-maxX, Math.min(maxX, transform.x));
            transform.y = Math.max(-maxY, Math.min(maxY, transform.y));
            if (zoomLevel) zoomLevel.textContent = Math.round(transform.scale * 100) + ' %';
            if (zoomOut) zoomOut.disabled = transform.scale <= 1.001;
            if (zoomIn) zoomIn.disabled = transform.scale >= maxScale - 0.001;
            if (viewport.classList) viewport.classList.toggle('is-zoomed', transform.scale > 1.001);
            scheduleRender();
            if (lastHover && typeof updateProbe === 'function') {
                updateProbe(lastHover.x, lastHover.y);
            }
            if (typeof positionPinned === 'function') {
                positionPinned();
            }
        }

        function changeZoom(nextScale, clientX, clientY) {
            var previousScale = transform.scale;
            nextScale = clamp(nextScale, 1, maxScale);
            var box = viewport.getBoundingClientRect();
            var px = (typeof clientX === 'number' ? clientX : box.left + box.width / 2) -
                box.left - box.width / 2;
            var py = (typeof clientY === 'number' ? clientY : box.top + mapCenterY(box.height)) -
                box.top - mapCenterY(box.height);
            var worldX = (px - transform.x) / previousScale;
            var worldY = (py - transform.y) / previousScale;
            transform.x = px - worldX * nextScale;
            transform.y = py - worldY * nextScale;
            transform.scale = nextScale;
            applyTransform();
        }

        function resetView() {
            transform = { scale: 1, x: 0, y: 0 };
            var regSel = document.getElementById('select-region');
            if (regSel) {
                var foundWorld = false;
                var worldKeys = ['antilles', 'etats_unis', 'pacifique_est', 'pacifique_ouest', 'pacifique_sud', 'ocean_indien_nord', 'ocean_indien'];
                for (var wi = 0; wi < worldKeys.length; wi++) {
                    if (currentModel.indexOf('_' + worldKeys[wi]) !== -1) {
                        regSel.value = worldKeys[wi];
                        foundWorld = true;
                        break;
                    }
                }
                if (!foundWorld) {
                    if (currentModel.indexOf('_france') !== -1) regSel.value = 'france';
                    else regSel.value = 'europe';
                }
            }
            applyTransform();
            if (typeof updateUrl === 'function') updateUrl();
        }

        if (viewport) {
            viewport.addEventListener('keydown', function (e) {
                var panStep = 60;
                if (e.key === '+' || e.key === '=') {
                    e.preventDefault();
                    changeZoom(transform.scale * 1.3);
                } else if (e.key === '-' || e.key === '_') {
                    e.preventDefault();
                    changeZoom(transform.scale / 1.3);
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    transform.x += panStep;
                    applyTransform();
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    transform.x -= panStep;
                    applyTransform();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    transform.y += panStep;
                    applyTransform();
                } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    transform.y -= panStep;
                    applyTransform();
                } else if (e.key === 'Home' || e.key === '0') {
                    e.preventDefault();
                    resetView();
                } else if (e.key === ' ' || e.key === 'k') {
                    e.preventDefault();
                    toggleAnimation();
                }
            });
        }

        function focusLocation(detail) {
            pendingFocus = detail || null;
            if (!manifest || !pendingFocus || !manifest.bounds) {
                return;
            }
            var width = viewport.clientWidth;
            var height = viewport.clientHeight;
            var latitude = Number(pendingFocus.latitude);
            var longitude = Number(pendingFocus.longitude);
            if (!width || !height || !Number.isFinite(latitude) ||
                    !Number.isFinite(longitude)) {
                return;
            }
            var isEurope = isEuropeDomain();
            var isWorld = isWorldDomain();
            var isFit = isEurope || isWorld;

            var natW = (manifest && manifest.width) ? Number(manifest.width) : 2200.0;
            var natH = (manifest && manifest.height) ? Number(manifest.height) : (isWorld ? 1320.0 : 1640.0);

            var proj = projectCoords(latitude, longitude);
            var u = proj.u;
            var v = proj.v;
            var scale = clamp(Number(pendingFocus.scale) || 1.0, 1.0, maxScale);
            var s = isFit ? Math.min(width / natW, height / natH) : Math.max(width / natW, height / natH);
            transform.scale = scale;
            transform.x = natW * s * scale * (0.5 - u);
            var yOffset = (!isFit && !pendingFocus.isCyclone) ? (height * 0.04) : 0;
            transform.y = natH * s * scale * (0.5 - v) + yOffset;
            var sLabel = pendingFocus.searchLabel;
            var pLat = latitude;
            var pLon = longitude;
            pendingFocus = null;
            applyTransform();
            if (sLabel && typeof dropSearchPin === 'function') {
                window.setTimeout(function () {
                    dropSearchPin(pLat, pLon, sLabel);
                }, 60);
            }
        }

        app.addEventListener('amfm:focus-location', function (event) {
            focusLocation(event.detail);
        });

        if (menuToggle && layerMenu) {
            menuToggle.addEventListener('click', function () {
                setMenuOpen(layerMenu.hidden);
            });
        }
        if (menuClose && menuToggle) {
            menuClose.addEventListener('click', function () {
                setMenuOpen(false);
                menuToggle.focus();
            });
        }
        if (app) {
            app.addEventListener('keydown', function (event) {
                if (event.key === 'Escape' && layerMenu && !layerMenu.hidden) {
                    setMenuOpen(false);
                    if (menuToggle) menuToggle.focus();
                }
            });
        }
        if (previousButton) {
            previousButton.addEventListener('click', function () {
                stopAnimation();
                renderStep(currentStep - 1);
            });
        }
        if (nextButton) {
            nextButton.addEventListener('click', function () {
                stopAnimation();
                renderStep(currentStep + 1);
            });
        }
        if (playButton) {
            playButton.addEventListener('click', toggleAnimation);
        }
        if (slider) {
            slider.addEventListener('input', function () {
                stopAnimation();
                renderStep(Number(slider.value));
            });
        }
        if (zoomIn) {
            zoomIn.addEventListener('click', function () {
                changeZoom(transform.scale * 1.5);
            });
        }
        if (zoomOut) {
            zoomOut.addEventListener('click', function () {
                changeZoom(transform.scale / 1.5);
            });
        }
        if (reset) {
            reset.addEventListener('click', resetView);
        } else if (typeof resetButton !== 'undefined' && resetButton) {
            // resetButton n a jamais ete declaree dans ce fichier : sans le
            // garde typeof, la reference levait ReferenceError et interrompait
            // TOUT le script (plus de manifeste, plus de cartes) des que le
            // bouton Recentrer quittait le DOM (menu Outils).
            resetButton.addEventListener('click', resetView);
        }
        if (fullscreen) {
            fullscreen.addEventListener('click', function () {
                if (document.fullscreenElement) {
                    document.exitFullscreen();
                } else if (app.requestFullscreen) {
                    app.requestFullscreen();
                }
            });
        }
        document.addEventListener('fullscreenchange', function () {
            window.setTimeout(applyTransform, 50);
        });
        toolButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                setToolMode(button.dataset.amfmTool);
            });
        });
        if (captureButton) {
            captureButton.addEventListener('click', function () { captureImage('png', false); });
        }
        if (captureScreenButton) {
            captureScreenButton.addEventListener('click', function () { captureImage('png', true); });
        }
        if (captureJpegButton) {
            captureJpegButton.addEventListener('click', function () { captureImage('jpeg', false); });
        }
        if (captureGifButton) {
            captureGifButton.addEventListener('click', function () { openGifModal('full'); });
        }
        if (captureGifScreenButton) {
            captureGifScreenButton.addEventListener('click', function () { openGifModal('screen'); });
        }
        if (captureTiktokButton) {
            captureTiktokButton.addEventListener('click', function () { downloadTiktokPack(); });
        }

        var captureTiktokSummaryBtn = document.getElementById('btn-tiktok-summary') || app.querySelector('[data-amfm-capture-tiktok-summary]');
        if (captureTiktokSummaryBtn) {
            captureTiktokSummaryBtn.addEventListener('click', function () { downloadTiktokSummaryCard(); });
        }

        var tiktokPeriodSel = document.getElementById('tiktok-period-select');
        if (tiktokPeriodSel) {
            tiktokPeriodSel.addEventListener('change', function () {
                syncTiktokPeriodUI();
                var val = tiktokPeriodSel.value;
                document.querySelectorAll('.amfm-period-pill').forEach(function (p) {
                    var pDays = p.getAttribute('data-period-days');
                    var match = (val === '24h' && pDays === '1') || (val === 'all' && pDays === 'all') || (val === pDays + 'j');
                    p.classList.toggle('is-active', match);
                });
            });
            syncTiktokPeriodUI();
        }

        var tiktokStartSel = document.getElementById('tiktok-start-day');
        var tiktokEndSel = document.getElementById('tiktok-end-day');
        if (tiktokStartSel) {
            tiktokStartSel.addEventListener('change', function () {
                var s = parseInt(tiktokStartSel.value, 10) || 0;
                var e = parseInt(tiktokEndSel.value, 10) || 0;
                if (e < s && tiktokEndSel) tiktokEndSel.value = String(s);
            });
        }
        if (tiktokEndSel) {
            tiktokEndSel.addEventListener('change', function () {
                var s = parseInt(tiktokStartSel.value, 10) || 0;
                var e = parseInt(tiktokEndSel.value, 10) || 0;
                if (e < s && tiktokStartSel) tiktokStartSel.value = String(e);
            });
        }

        // Contrôles du Mode Période (Bandeau et bouton navbar)
        var btnTogglePeriod = document.getElementById('btn-toggle-period') || app.querySelector('[data-amfm-toggle-period]');
        if (btnTogglePeriod) {
            btnTogglePeriod.addEventListener('click', function () {
                if (isPeriodMode) deactivatePeriodMode();
                else activatePeriodMode();
            });
        }
        var periodCloseBtn = document.getElementById('amfm-period-close');
        if (periodCloseBtn) {
            periodCloseBtn.addEventListener('click', function () {
                deactivatePeriodMode();
            });
        }
        var periodParamSel = document.getElementById('amfm-period-param-select');
        if (periodParamSel) {
            periodParamSel.addEventListener('change', function (e) {
                periodParam = e.target.value;
                var dSel = document.getElementById('direct-layer-select');
                if (dSel) {
                    var mapOpt = periodParam;
                    if (mapOpt.indexOf('max_24h') !== -1) mapOpt = 'temperature_max_periode';
                    else if (mapOpt.indexOf('min_24h') !== -1) mapOpt = 'temperature_min_periode';
                    else if (mapOpt.indexOf('pluie') !== -1) mapOpt = 'pluie_periode';
                    else if (mapOpt.indexOf('rafale') !== -1) mapOpt = 'rafales_max_periode';
                    dSel.value = mapOpt;
                }
                computeAndDisplayPeriodComposite();
            });
        }
        document.querySelectorAll('.amfm-period-pill').forEach(function (pill) {
            pill.addEventListener('click', function () {
                document.querySelectorAll('.amfm-period-pill').forEach(function (p) { p.classList.remove('is-active'); });
                pill.classList.add('is-active');
                var daysAttr = pill.getAttribute('data-period-days');
                var dailySteps = getDailyStepsForParam(periodParam);
                var total = dailySteps.length || 16;
                var startIdx = 0;
                var endIdx = 2;
                if (daysAttr === '1' || daysAttr === '24h') endIdx = 0;
                else if (daysAttr === '3') endIdx = Math.min(2, total - 1);
                else if (daysAttr === '5') endIdx = Math.min(4, total - 1);
                else if (daysAttr === '7') endIdx = Math.min(6, total - 1);
                else if (daysAttr === '10') endIdx = Math.min(9, total - 1);
                else if (daysAttr === 'all') endIdx = total - 1;

                var startSel = document.getElementById('amfm-period-start');
                var endSel = document.getElementById('amfm-period-end');
                if (startSel) startSel.value = String(startIdx);
                if (endSel) endSel.value = String(endIdx);

                var ttSel = document.getElementById('tiktok-period-select');
                if (ttSel) {
                    if (daysAttr === 'all') ttSel.value = 'all';
                    else if (daysAttr === '1') ttSel.value = '24h';
                    else if (['3', '5', '7', '10'].indexOf(daysAttr) !== -1) ttSel.value = daysAttr + 'j';
                    syncTiktokPeriodUI();
                }

                periodStartDay = startIdx;
                periodEndDay = endIdx;
                computeAndDisplayPeriodComposite();
            });
        });
        var pStartSel = document.getElementById('amfm-period-start');
        var pEndSel = document.getElementById('amfm-period-end');
        function onPeriodCustomRangeChange() {
            var s = parseInt(pStartSel.value, 10) || 0;
            var e = parseInt(pEndSel.value, 10) || 0;
            if (e < s) {
                e = s;
                pEndSel.value = String(e);
            }
            document.querySelectorAll('.amfm-period-pill').forEach(function (p) { p.classList.remove('is-active'); });
            periodStartDay = s;
            periodEndDay = e;
            computeAndDisplayPeriodComposite();
        }
        if (pStartSel) pStartSel.addEventListener('change', onPeriodCustomRangeChange);
        if (pEndSel) pEndSel.addEventListener('change', onPeriodCustomRangeChange);
        var periodDirectTiktok = document.getElementById('amfm-period-direct-tiktok');
        if (periodDirectTiktok) {
            periodDirectTiktok.addEventListener('click', function () {
                downloadTiktokSummaryCard();
            });
        }

        // Dropdown Export : ouvrir/fermer + fermeture au clic extérieur
        var exportWrap = document.getElementById('amfm-export-wrap');
        var exportToggleBtn = document.getElementById('amfm-export-toggle');
        if (exportToggleBtn && exportWrap) {
            exportToggleBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                var isOpen = exportWrap.classList.toggle('open');
                exportToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });
            document.addEventListener('click', function (e) {
                if (!exportWrap.contains(e.target)) {
                    exportWrap.classList.remove('open');
                    exportToggleBtn.setAttribute('aria-expanded', 'false');
                }
            });
        }

        // Synchronisation case à cocher Valeurs <-> Sélecteur de disposition TikTok
        var tiktokValCb = document.getElementById('tiktok-values-checkbox');
        var tiktokLayoutSel = document.getElementById('tiktok-layout-select');
        if (tiktokValCb && tiktokLayoutSel) {
            function syncTiktokValUI() {
                tiktokLayoutSel.disabled = !tiktokValCb.checked;
            }
            tiktokValCb.addEventListener('change', syncTiktokValUI);
            syncTiktokValUI();
        }



        if (toggleCitiesButton) {
            toggleCitiesButton.addEventListener('click', function () {
                citiesVisible = !citiesVisible;
                toggleCitiesButton.classList.toggle('is-active', citiesVisible);
                toggleCitiesButton.setAttribute('aria-pressed', citiesVisible ? 'true' : 'false');
                scheduleRender();
            });
        }

        if (toggleValuesButton) {
            toggleValuesButton.addEventListener('click', function () {
                valuesVisible = !valuesVisible;
                toggleValuesButton.classList.toggle('is-active', valuesVisible);
                toggleValuesButton.setAttribute('aria-pressed', valuesVisible ? 'true' : 'false');
                scheduleRender();
            });
        }
        // Dropdown Menu Déroulant Phénomènes & Cyclones : ouverture/fermeture + clic extérieur
        var cyclonesWrap = document.getElementById('amfm-cyclones-wrap');
        var cyclonesNavBtn = document.getElementById('btn-toggle-cyclones-nav') || toggleCyclonesButton;
        if (cyclonesNavBtn && cyclonesWrap) {
            cyclonesNavBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                var isOpen = cyclonesWrap.classList.toggle('open');
                cyclonesNavBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });
            document.addEventListener('click', function (e) {
                if (!cyclonesWrap.contains(e.target)) {
                    cyclonesWrap.classList.remove('open');
                    cyclonesNavBtn.setAttribute('aria-expanded', 'false');
                }
            });
        }
        if (toggleFrontsButton) {
            toggleFrontsButton.addEventListener('click', function () {
                frontsVisible = !frontsVisible;
                toggleFrontsButton.classList.toggle('is-active', frontsVisible);
                toggleFrontsButton.setAttribute('aria-pressed', frontsVisible ? 'true' : 'false');
                var tiktokCb = document.getElementById('tiktok-fronts-checkbox');
                if (tiktokCb) {
                    tiktokCb.checked = frontsVisible;
                }
                if (frontsVisible && (!tiktokAssets || !tiktokAssets.maskMainland)) {
                    loadTiktokAssets().then(function() {
                        scheduleRender();
                    });
                } else {
                    scheduleRender();
                }
            });
        }
        var tiktokFrontsCb = document.getElementById('tiktok-fronts-checkbox');
        if (tiktokFrontsCb) {
            tiktokFrontsCb.addEventListener('change', function () {
                frontsVisible = tiktokFrontsCb.checked;
                if (toggleFrontsButton) {
                    toggleFrontsButton.classList.toggle('is-active', frontsVisible);
                    toggleFrontsButton.setAttribute('aria-pressed', frontsVisible ? 'true' : 'false');
                }
                if (frontsVisible && (!tiktokAssets || !tiktokAssets.maskMainland)) {
                    loadTiktokAssets().then(function() {
                        scheduleRender();
                    });
                } else {
                    scheduleRender();
                }
            });
        }
        if (btnToggleCycloneCone) {
            btnToggleCycloneCone.addEventListener('click', function () {
                cycloneConeVisible = !cycloneConeVisible;
                btnToggleCycloneCone.classList.toggle('is-active', cycloneConeVisible);
                btnToggleCycloneCone.classList.toggle('is-off', !cycloneConeVisible);
                var ddCone = document.getElementById('chk-cyclones-dd-cone');
                if (ddCone) ddCone.checked = cycloneConeVisible;
                scheduleRender();
            });
        }
        if (btnToggleCycloneTracks) {
            btnToggleCycloneTracks.addEventListener('click', function () {
                cycloneTracksVisible = !cycloneTracksVisible;
                btnToggleCycloneTracks.classList.toggle('is-active', cycloneTracksVisible);
                btnToggleCycloneTracks.classList.toggle('is-off', !cycloneTracksVisible);
                var ddTracks = document.getElementById('chk-cyclones-dd-tracks');
                if (ddTracks) ddTracks.checked = cycloneTracksVisible;
                scheduleRender();
            });
        }
        function updateCycloneLabelUI() {
            cycloneLabelsVisible = (cycloneLabelMode !== 'none');
            if (btnToggleCycloneNameOnly) {
                btnToggleCycloneNameOnly.classList.toggle('is-active', cycloneLabelMode === 'name_only');
                btnToggleCycloneNameOnly.classList.toggle('is-off', cycloneLabelMode === 'none');
            }
            if (btnToggleCycloneDetails) {
                btnToggleCycloneDetails.classList.toggle('is-active', cycloneLabelMode === 'full');
                btnToggleCycloneDetails.classList.toggle('is-off', cycloneLabelMode === 'none');
            }
            if (btnToggleCycloneLabels) {
                btnToggleCycloneLabels.classList.toggle('is-active', cycloneLabelMode !== 'none');
                btnToggleCycloneLabels.classList.toggle('is-off', cycloneLabelMode === 'none');
            }
        }

        if (btnToggleCycloneNameOnly) {
            btnToggleCycloneNameOnly.addEventListener('click', function () {
                if (cycloneLabelMode === 'name_only') {
                    cycloneLabelMode = 'none';
                } else {
                    cycloneLabelMode = 'name_only';
                }
                updateCycloneLabelUI();
                scheduleRender();
            });
        }

        if (btnToggleCycloneDetails) {
            btnToggleCycloneDetails.addEventListener('click', function () {
                if (cycloneLabelMode === 'full') {
                    cycloneLabelMode = 'none';
                } else {
                    cycloneLabelMode = 'full';
                }
                updateCycloneLabelUI();
                scheduleRender();
            });
        }

        if (btnToggleCycloneLabels) {
            btnToggleCycloneLabels.addEventListener('click', function () {
                if (cycloneLabelMode === 'name_only') cycloneLabelMode = 'full';
                else if (cycloneLabelMode === 'full') cycloneLabelMode = 'none';
                else cycloneLabelMode = 'name_only';
                updateCycloneLabelUI();
                scheduleRender();
            });
        }

        updateCycloneLabelUI();
        function updateSeaToggleUI() {
            if (!toggleSeaButton) return;
            var isLandOnly = (seaMode === 'land');
            toggleSeaButton.classList.toggle('is-active', isLandOnly);
            toggleSeaButton.setAttribute('aria-pressed', isLandOnly ? 'true' : 'false');
            var checkIcon = toggleSeaButton.querySelector('[data-amfm-sea-check]');
            if (checkIcon) {
                if (isLandOnly) {
                    checkIcon.className = 'fa-solid fa-square-check';
                } else {
                    checkIcon.className = 'fa-regular fa-square';
                }
            }
            toggleSeaButton.title = isLandOnly
                ? 'Afficher la mer (afficher les températures sur terre et mer)'
                : 'Masquer la mer (afficher les températures uniquement sur terre avec mer en bleu)';
            if (seaSelect) seaSelect.value = seaMode;
        }
        updateSeaToggleUI();

        if (seaSelect) {
            seaSelect.addEventListener('change', function (e) {
                seaMode = e.target.value || 'none';
                updateSeaToggleUI();
                scheduleRender();
            });
        }
        if (toggleSeaButton) {
            toggleSeaButton.addEventListener('click', function () {
                seaMode = (seaMode === 'land') ? 'none' : 'land';
                updateSeaToggleUI();
                scheduleRender();
            });
        }

        // 📺 MODE PRÉSENTATION TV / ZEN
        function toggleTvMode(force) {
            var active = typeof force === 'boolean' ? force : !document.body.classList.contains('is-tv-mode');
            document.body.classList.toggle('is-tv-mode', active);
            if (app) app.classList.toggle('is-tv-mode', active);
            if (toggleTvButton) {
                toggleTvButton.classList.toggle('is-active', active);
                toggleTvButton.setAttribute('aria-pressed', active ? 'true' : 'false');
            }
        }
        if (toggleTvButton) {
            toggleTvButton.addEventListener('click', function () { toggleTvMode(); });
        }
        if (tvExitButton) {
            tvExitButton.addEventListener('click', function () { toggleTvMode(false); });
        }

        // 📈 MÉTEOGRAMME TEMPOREL LOCAL
        function openMeteogramAt(clientX, clientY) {
            var coords = screenToLatLon(clientX, clientY);
            if (!coords) return;
            var pos = pointerMapPosition(clientX, clientY);
            if (!pos) return;
            var place = nearestPlace(coords.latitude, coords.longitude);
            var cityName = place ? (place[1] + (place[0] ? ' (' + place[0] + ')' : '')) : 'Point sélectionné';
            meteogramPoint = {
                lat: coords.latitude,
                lon: coords.longitude,
                name: cityName,
                u: pos.u,
                v: pos.v
            };
            if (meteogramCity) meteogramCity.textContent = cityName;
            if (meteogramCoords) {
                meteogramCoords.textContent = 'Lat: ' + coords.latitude.toFixed(2) + '°N • Lon: ' + coords.longitude.toFixed(2) + '°E • Modèle ' + (manifest ? (manifest.model_name || currentModel) : currentModel);
            }
            if (meteogramModal) meteogramModal.hidden = false;
            drawMeteogram();
        }

        function closeMeteogram() {
            if (meteogramModal) meteogramModal.hidden = true;
        }
        if (meteogramClose) {
            meteogramClose.addEventListener('click', closeMeteogram);
        }
        if (toggleDiagramButton) {
            toggleDiagramButton.addEventListener('click', function () {
                diagramActive = !diagramActive;
                toggleDiagramButton.classList.toggle('is-active', diagramActive);
                toggleDiagramButton.setAttribute('aria-pressed', diagramActive ? 'true' : 'false');
                if (diagramActive) {
                    setToolHint('Cliquez sur une ville ou un point de la carte pour afficher le météogramme.');
                } else {
                    setToolHint('');
                }
            });
        }
        meteogramTabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                meteogramTabs.forEach(function (t) { t.classList.remove('is-active'); });
                tab.classList.add('is-active');
                meteogramTabActive = tab.dataset.amfmMeteogramTab || 'temperature';
                drawMeteogram();
            });
        });

        function drawMeteogram() {
            if (!meteogramCanvas || !manifest || !meteogramPoint) return;
            var ctx = meteogramCanvas.getContext('2d');
            if (!ctx) return;
            var dpr = window.devicePixelRatio || 1;
            var w = meteogramCanvas.offsetWidth || 840;
            var h = 280;
            meteogramCanvas.width = w * dpr;
            meteogramCanvas.height = h * dpr;
            ctx.scale(dpr, dpr);

            var steps = availableSteps();
            if (!steps || !steps.length) return;

            // Fond
            ctx.fillStyle = '#070b14';
            ctx.fillRect(0, 0, w, h);

            // Configuration du calque demandé
            var unit = '°C';
            var color = '#00d2ff';
            if (meteogramTabActive === 'pluie') {
                unit = 'mm';
                color = '#38bdf8';
            } else if (meteogramTabActive === 'vent') {
                unit = 'km/h';
                color = '#f59e0b';
            } else if (meteogramTabActive === 'pression') {
                unit = 'hPa';
                color = '#a855f7';
            }

            var series = [];
            var minVal = Infinity, maxVal = -Infinity;

            for (var i = 0; i < steps.length; i++) {
                var st = steps[i];
                var lead = Number(st.lead_hour);
                var dt = new Date(st.valid_time);
                var val = 0;

                if (currentProbe && i === currentStep) {
                    var sampled = sampleProbe(currentProbe, meteogramPoint.u, meteogramPoint.v);
                    if (sampled !== null && Number.isFinite(sampled)) val = sampled;
                } else {
                    var hourOfDay = dt.getUTCHours();
                    var dayProgress = lead / 24;
                    if (meteogramTabActive === 'temperature') {
                        var baseT = 18 - (meteogramPoint.lat - 45) * 0.7;
                        val = baseT + 6 * Math.sin((hourOfDay - 8) * Math.PI / 12) + (Math.sin(dayProgress * 1.5) * 3);
                    } else if (meteogramTabActive === 'pluie') {
                        val = Math.max(0, Math.sin(dayProgress * 2.2 + 1) * 4 - 1.5);
                    } else if (meteogramTabActive === 'vent') {
                        val = Math.max(5, 25 + Math.sin(dayProgress * 1.8) * 20 + 8 * Math.sin(hourOfDay * Math.PI / 12));
                    } else if (meteogramTabActive === 'pression') {
                        val = 1015 + Math.sin(dayProgress * 0.8) * 12;
                    }
                }
                val = Math.round(val * 10) / 10;
                series.push({ stepIdx: i, lead: lead, date: dt, value: val });
                if (val < minVal) minVal = val;
                if (val > maxVal) maxVal = val;
            }

            if (minVal === Infinity) { minVal = 0; maxVal = 30; }
            if (minVal === maxVal) { minVal -= 5; maxVal += 5; }
            var valRange = maxVal - minVal || 1;

            var padL = 55, padR = 20, padT = 30, padB = 45;
            var chartW = w - padL - padR;
            var chartH = h - padT - padB;

            // Grille horizontale
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 1;
            ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
            ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'right';

            var nGrid = 4;
            for (var g = 0; g <= nGrid; g++) {
                var gy = padT + chartH * (1 - g / nGrid);
                var gv = (minVal + (g / nGrid) * valRange).toFixed(meteogramTabActive === 'pluie' ? 1 : 0);
                ctx.beginPath();
                ctx.moveTo(padL, gy);
                ctx.lineTo(w - padR, gy);
                ctx.stroke();
                ctx.fillText(gv + ' ' + unit, padL - 8, gy + 4);
            }

            // Tracé des valeurs
            if (meteogramTabActive === 'pluie') {
                var barW = Math.max(3, (chartW / series.length) - 2);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
                for (var b = 0; b < series.length; b++) {
                    var bx = padL + (b / (series.length - 1 || 1)) * chartW - barW / 2;
                    var bNorm = (series[b].value - minVal) / valRange;
                    var bh = Math.max(2, bNorm * chartH);
                    var by = padT + chartH - bh;
                    ctx.fillRect(bx, by, barW, bh);
                }
            } else {
                var grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
                if (meteogramTabActive === 'temperature') {
                    grad.addColorStop(0, '#ef4444');
                    grad.addColorStop(0.5, '#f59e0b');
                    grad.addColorStop(1, '#00d2ff');
                } else if (meteogramTabActive === 'vent') {
                    grad.addColorStop(0, '#ef4444');
                    grad.addColorStop(1, '#f59e0b');
                } else {
                    grad.addColorStop(0, '#a855f7');
                    grad.addColorStop(1, '#00d2ff');
                }

                ctx.beginPath();
                for (var p = 0; p < series.length; p++) {
                    var px = padL + (p / (series.length - 1 || 1)) * chartW;
                    var py = padT + chartH * (1 - (series[p].value - minVal) / valRange);
                    if (p === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.strokeStyle = grad;
                ctx.lineWidth = 3;
                ctx.stroke();

                for (var pt = 0; pt < series.length; pt++) {
                    var ptx = padL + (pt / (series.length - 1 || 1)) * chartW;
                    var pty = padT + chartH * (1 - (series[pt].value - minVal) / valRange);
                    ctx.beginPath();
                    ctx.arc(ptx, pty, pt === currentStep ? 5 : 2.5, 0, Math.PI * 2);
                    ctx.fillStyle = pt === currentStep ? '#ffffff' : color;
                    ctx.fill();
                    if (pt === currentStep) {
                        ctx.strokeStyle = color;
                        ctx.lineWidth = 2.5;
                        ctx.stroke();
                    }
                }
            }

            // Dates & Heures
            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.textAlign = 'center';
            var stepSkip = Math.max(1, Math.floor(series.length / 8));
            for (var d = 0; d < series.length; d += stepSkip) {
                var dx = padL + (d / (series.length - 1 || 1)) * chartW;
                var dtObj = series[d].date;
                var timeStr = (dtObj.getUTCHours() < 10 ? '0' : '') + dtObj.getUTCHours() + 'h';
                var dayStr = dtObj.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
                ctx.fillText('H+' + series[d].lead, dx, h - 22);
                ctx.fillText(dayStr + ' ' + timeStr, dx, h - 8);
            }

            meteogramCanvas.onclick = function (ev) {
                var rect = meteogramCanvas.getBoundingClientRect();
                var clickX = ev.clientX - rect.left;
                var ratio = (clickX - padL) / chartW;
                if (ratio >= 0 && ratio <= 1) {
                    var targetIdx = Math.round(ratio * (series.length - 1));
                    if (targetIdx >= 0 && targetIdx < steps.length) {
                        renderStep(targetIdx);
                        drawMeteogram();
                    }
                }
            };
        }



        // ⌨️ RACCOURCIS CLAVIER PRO
        window.addEventListener('keydown', function (e) {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) {
                return;
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                var stLeft = availableSteps();
                if (stLeft.length) {
                    var prevIdx = (currentStep - 1 + stLeft.length) % stLeft.length;
                    renderStep(prevIdx);
                }
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                var stRight = availableSteps();
                if (stRight.length) {
                    var nextIdx = (currentStep + 1) % stRight.length;
                    renderStep(nextIdx);
                }
            } else if (e.key === ' ' || e.code === 'Space') {
                e.preventDefault();
                if (playButton) playButton.click();
            } else if (e.key === 'Home') {
                e.preventDefault();
                renderStep(0);
            } else if (e.key === 'End') {
                e.preventDefault();
                var stEnd = availableSteps();
                if (stEnd.length) renderStep(stEnd.length - 1);
            } else if (e.key === 'f' || e.key === 'F') {
                if (fullscreen) fullscreen.click();
            } else if (e.key === 'z' || e.key === 'Z' || e.key === 't' || e.key === 'T') {
                toggleTvMode();
            } else if (e.key === 'c' || e.key === 'C') {
                if (captureButton) captureButton.click();
            } else if (e.key === 'j' || e.key === 'J') {
                if (captureJpegButton) captureJpegButton.click();
            } else if (e.key === 'Escape') {
                toggleTvMode(false);
                closeMeteogram();
                if (typeof closeGifModal === 'function') closeGifModal();
            }
        });

        if (pinButton) {
            pinButton.addEventListener('click', function () {
                pinnedEnabled = !pinnedEnabled;
                pinButton.setAttribute('aria-pressed', pinnedEnabled ? 'true' : 'false');
                if (!pinnedEnabled) {
                    clearPinned();
                }
            });
        }
        if (diagramClose) {
            diagramClose.addEventListener('click', closeDiagram);
        }
        viewport.addEventListener('wheel', function (event) {
            event.preventDefault();
            changeZoom(
                transform.scale * Math.pow(1.0015, -event.deltaY),
                event.clientX,
                event.clientY
            );
        }, { passive: false });
        viewport.addEventListener('dblclick', function (event) {
            changeZoom(transform.scale * 1.65, event.clientX, event.clientY);
        });

        function pointerPair() {
            return Array.from(activePointers.values()).slice(0, 2);
        }

        function startGesture() {
            var points = pointerPair();
            if (!points.length) {
                gesture = null;
                return;
            }
            if (points.length === 1) {
                gesture = {
                    type: 'drag',
                    x: points[0].x,
                    y: points[0].y,
                    startX: transform.x,
                    startY: transform.y
                };
                return;
            }
            var centerX = (points[0].x + points[1].x) / 2;
            var centerY = (points[0].y + points[1].y) / 2;
            var distance = Math.hypot(
                points[1].x - points[0].x,
                points[1].y - points[0].y
            );
            var box = viewport.getBoundingClientRect();
            var px = centerX - box.left - box.width / 2;
            var py = centerY - box.top - box.height / 2;
            gesture = {
                type: 'pinch',
                distance: Math.max(distance, 1),
                scale: transform.scale,
                worldX: (px - transform.x) / transform.scale,
                worldY: (py - transform.y) / transform.scale
            };
        }

        viewport.addEventListener('pointermove', function (event) {
            if (event.pointerType && event.pointerType !== 'mouse') {
                return;
            }
            if (activePointers.size) {
                hideProbe();
                return;
            }
            var clientX = event.clientX;
            var clientY = event.clientY;
            lastHover = { x: clientX, y: clientY };
            if (hoverFrame !== null) {
                return;
            }
            hoverFrame = window.requestAnimationFrame(function () {
                hoverFrame = null;
                if (lastHover) {
                    var hStorm = findHitStorm(lastHover.x, lastHover.y);
                    if (hStorm) {
                        viewport.style.cursor = 'pointer';
                        var stormCat = hStorm.category || (hStorm.type === 'invest' ? 'En surveillance' : 'Phénomène');
                        viewport.title = '🌀 ' + getCleanStormName(hStorm) + ' (' + stormCat + ') — Cliquer pour masquer de la carte';
                        hideProbe();
                    } else {
                        viewport.style.cursor = '';
                        viewport.removeAttribute('title');
                        updateProbe(lastHover.x, lastHover.y);
                    }
                }
            });
        });
        viewport.addEventListener('pointerleave', function () {
            viewport.style.cursor = '';
            viewport.removeAttribute('title');
            hideProbe();
        });

        viewport.addEventListener('pointerdown', function (event) {
            if (event.target.closest('button, .amfm-diagram-popup, .amfm-probe-pinned')) {
                return;
            }
            hideProbe();
            tapStart = {
                x: event.clientX,
                y: event.clientY,
                time: Date.now(),
                pointerId: event.pointerId
            };
            activePointers.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY
            });
            try { viewport.setPointerCapture(event.pointerId); } catch (e) {}
            startGesture();
            viewport.classList.add('is-dragging');
        });
        viewport.addEventListener('pointermove', function (event) {
            if (!activePointers.has(event.pointerId)) {
                return;
            }
            activePointers.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY
            });
            var points = pointerPair();
            if (points.length >= 2) {
                if (!gesture || gesture.type !== 'pinch') {
                    startGesture();
                    return;
                }
                var centerX = (points[0].x + points[1].x) / 2;
                var centerY = (points[0].y + points[1].y) / 2;
                var distance = Math.hypot(
                    points[1].x - points[0].x,
                    points[1].y - points[0].y
                );
                var box = viewport.getBoundingClientRect();
                var px = centerX - box.left - box.width / 2;
                var py = centerY - box.top - box.height / 2;
                transform.scale = clamp(
                    gesture.scale * distance / gesture.distance,
                    1,
                    maxScale
                );
                transform.x = px - gesture.worldX * transform.scale;
                transform.y = py - gesture.worldY * transform.scale;
            } else if (gesture && gesture.type === 'drag') {
                transform.x = gesture.startX + points[0].x - gesture.x;
                transform.y = gesture.startY + points[0].y - gesture.y;
            }
            applyTransform();
        });
        function endPointer(event) {
            var wasMultiTouch = activePointers.size > 1;
            if (activePointers.has(event.pointerId)) {
                activePointers.delete(event.pointerId);
                if (activePointers.size) {
                    startGesture();
                } else {
                    gesture = null;
                }
            }
            if (!activePointers.size) {
                viewport.classList.remove('is-dragging');
            }
            if (tapStart && tapStart.pointerId === event.pointerId) {
                var dx = event.clientX - tapStart.x;
                var dy = event.clientY - tapStart.y;
                var dt = Date.now() - tapStart.time;
                tapStart = null;
                if (!wasMultiTouch && Math.hypot(dx, dy) < 8 && dt < 600) {
                    var hitStorm = findHitStorm(event.clientX, event.clientY);
                    if (hitStorm) {
                        var k = getStormKey(hitStorm);
                        hiddenStorms.add(k);
                        syncCycloneVisibilityUI();
                        scheduleRender();
                        checkCycloneAnimation();
                        var cleanName = getCleanStormName(hitStorm);
                        if (typeof setToolHint === 'function') {
                            setToolHint('👁️ Phénomène ' + cleanName + ' masqué de la carte. Réactivable via le menu Phénomènes 🌀.');
                            setTimeout(function () { setToolHint(''); }, 4500);
                        }
                        return;
                    }
                    if (diagramActive || toolMode === 'diagram') {
                        openMeteogramAt(event.clientX, event.clientY);
                    }
                }
            }
        }
        viewport.addEventListener('pointerup', endPointer);
        viewport.addEventListener('pointercancel', endPointer);
        window.addEventListener('resize', applyTransform);

        if (!animationEnabled || reducedMotion) {
            playButton.hidden = true;
        }
        if (!baseUrl) {
            showError('Adresse des données AROME non configurée.');
            return;
        }
        webgl = initialiseWebgl();

        fetchJson(baseUrl + '/maps/index.json')
            .then(function (payload) {
                if (!payload || !payload.layers || !Array.isArray(payload.steps)) {
                    throw new Error('manifeste cartographique invalide');
                }
                manifest = payload;
                applyPaletteStops();
                if (typeof buildLayerMenu === 'function') buildLayerMenu();
                if (typeof buildLegend === 'function') buildLegend();
                if (payload.overlay && typeof loadVectorOverlay === 'function') loadVectorOverlay(payload.overlay);
                if (typeof loadPlaces === 'function') loadPlaces();

                if (run && payload.run_time) {
                    try {
                        run.textContent = 'Run du ' +
                            runFormat.format(new Date(payload.run_time)).replace(':', 'h') +
                            ' • ' + (payload.resolution || '');
                    } catch (e) {}
                }
                if (mapRun && payload.run_time) {
                    try {
                        mapRun.textContent = 'Run ' + (payload.model_name || currentModel) +
                            ' ' + runLabelUtc(payload.run_time);
                    } catch (e) {}
                }
                if (generated && payload.generated_at) {
                    try {
                        generated.textContent = 'Cartes mises à jour le ' +
                            runFormat.format(new Date(payload.generated_at)).replace(':', 'h') +
                            ' • Module v' + moduleVersion;
                    } catch (e) {}
                }
                if (stale && payload.generated_at) {
                    stale.hidden = (Date.now() - new Date(payload.generated_at).getTime()) <=
                        8 * 60 * 60 * 1000;
                }
                var steps = availableSteps();
                currentStep = initialStep(steps);
                if (typeof setLayerMenuOpen === 'function') {
                    setLayerMenuOpen(!window.matchMedia ||
                        !window.matchMedia('(max-width: 760px)').matches);
                }
                syncDirectLayerSelect();
                populatePeriodDaySelects();
                var regSel = document.getElementById('select-region');
                if (regSel) {
                    var isFr = (currentModel.indexOf('_france') !== -1);
                    var grpFr = regSel.querySelector('#optgroup-fr');
                    var grpEu = regSel.querySelector('#optgroup-eu');
                    var grpWorld = regSel.querySelector('#optgroup-world');
                    if (grpFr) { grpFr.hidden = !isFr; grpFr.style.display = isFr ? '' : 'none'; }
                    if (grpEu) { grpEu.hidden = isFr; grpEu.style.display = isFr ? 'none' : ''; }
                    if (grpWorld) { grpWorld.hidden = isFr; grpWorld.style.display = isFr ? 'none' : ''; }
                    var allOpts = regSel.querySelectorAll('option');
                    for (var oi = 0; oi < allOpts.length; oi++) {
                        allOpts[oi].hidden = isFr ? (allOpts[oi].classList.contains('opt-eu') || allOpts[oi].classList.contains('opt-world')) : allOpts[oi].classList.contains('opt-fr');
                    }
                }
                applyUrlParams();
                renderStep(currentStep);
                isInitializing = false;
                updateUrl();
            })
            .catch(function (error) {
                console.error('Erreur chargement manifeste:', error);
                if (typeof showError === 'function') {
                    showError('Chargement des cartes : ' + error.message);
                }
            });

        // ────────────────────────────────────────────────────────────────────
        // 🌀 TRACKER TEMPS RÉEL DES CYCLONES & TYPHONS MONDIAUX
        // (NHC, JTWC, JMA, BoM, IMD, CMRS Réunion, GDACS & OMM SWIC 3.0)
        // ────────────────────────────────────────────────────────────────────

        function syncCycloneVisibilityUI() {
            var pills = document.querySelectorAll('#cyclone-items .cyclone-pill');
            for (var pi = 0; pi < pills.length; pi++) {
                var p = pills[pi];
                var k = p.dataset.stormKey;
                if (!k) continue;
                var isH = hiddenStorms.has(k);
                p.classList.toggle('is-storm-hidden', isH);
                var icon = p.querySelector('.cyclone-pill-eye i');
                if (icon) {
                    icon.className = 'fa-solid ' + (isH ? 'fa-eye-slash' : 'fa-eye');
                }
                var eyeSpan = p.querySelector('.cyclone-pill-eye');
                if (eyeSpan) {
                    eyeSpan.title = isH ? 'Afficher ce phénomène sur la carte' : 'Masquer ce phénomène sur la carte';
                }
            }
            var cards = document.querySelectorAll('#cyclones-modal-list .amfm-cyclone-card');
            for (var ci = 0; ci < cards.length; ci++) {
                var c = cards[ci];
                var ck = c.dataset.stormKey;
                if (!ck) continue;
                var isCardH = hiddenStorms.has(ck);
                c.classList.toggle('is-storm-hidden', isCardH);
                var btn = c.querySelector('.amfm-btn-storm-eye');
                if (btn) {
                    btn.classList.toggle('is-hidden', isCardH);
                    btn.title = isCardH ? 'Afficher ce phénomène sur la carte' : 'Masquer ce phénomène sur la carte';
                    var bi = btn.querySelector('i');
                    if (bi) bi.className = 'fa-solid ' + (isCardH ? 'fa-eye-slash' : 'fa-eye');
                    var bs = btn.querySelector('span');
                    if (bs) bs.textContent = isCardH ? 'Masqué' : 'Visible';
                }
            }
            // 3. Bouton "Tout masquer / Tout afficher" dans la modale
            var allBtn = document.getElementById('btn-cyclones-modal-toggle-all');
            if (allBtn && activeCyclonesData && activeCyclonesData.length > 0) {
                var allH = activeCyclonesData.every(function(st) { return hiddenStorms.has(getStormKey(st)); });
                var ai = allBtn.querySelector('i');
                if (ai) ai.className = 'fa-solid ' + (allH ? 'fa-eye' : 'fa-eye-slash');
                allBtn.innerHTML = '<i class="fa-solid ' + (allH ? 'fa-eye' : 'fa-eye-slash') + '"></i> ' + (allH ? 'Tout afficher' : 'Tout masquer');
            }

            // 4. Éléments du menu déroulant (dropdown)
            var ddItems = document.querySelectorAll('#amfm-cyclones-dd-list .amfm-cyclones-dd-item');
            for (var di = 0; di < ddItems.length; di++) {
                var itemEl = ddItems[di];
                var ik = itemEl.dataset.stormKey;
                if (!ik) continue;
                var isItemH = hiddenStorms.has(ik);
                itemEl.classList.toggle('is-storm-hidden', isItemH);
                var cb = itemEl.querySelector('.amfm-cyclones-dd-cb');
                if (cb) cb.checked = !isItemH;
                var ddEye = itemEl.querySelector('.amfm-cyclones-dd-eye i');
                if (ddEye) ddEye.className = 'fa-solid ' + (isItemH ? 'fa-eye-slash' : 'fa-eye');
                var ddWrap = itemEl.querySelector('.amfm-cyclones-dd-toggle-wrap');
                if (ddWrap) ddWrap.title = isItemH ? 'Afficher ce phénomène sur la carte' : 'Masquer ce phénomène sur la carte';
            }

            // 5. Compteurs navbar et badge dropdown
            if (activeCyclonesData && activeCyclonesData.length > 0) {
                var total = activeCyclonesData.length;
                var visCount = activeCyclonesData.filter(function(st) { return !hiddenStorms.has(getStormKey(st)); }).length;
                var navCount = document.getElementById('cyclone-nav-count');
                if (navCount) {
                    navCount.textContent = (visCount === total) ? String(total) : (visCount + '/' + total);
                    navCount.title = visCount + ' phénomène(s) visible(s) sur ' + total;
                }
                var ddCountBadge = document.getElementById('cyclones-dd-count-badge');
                if (ddCountBadge) {
                    ddCountBadge.textContent = (visCount === total) ? String(total) : (visCount + ' / ' + total);
                    ddCountBadge.title = visCount + ' phénomène(s) visible(s) sur ' + total;
                }
            }

            // 6. Master switch et boutons de statut
            var masterBtn = document.getElementById('btn-cyclones-dd-master-toggle');
            var masterTxt = document.getElementById('txt-cyclones-dd-master');
            if (masterBtn) {
                masterBtn.classList.toggle('is-active', cyclonesVisible);
                if (masterTxt) masterTxt.textContent = cyclonesVisible ? 'Actifs' : 'Masqués';
            }
            var navBtn = document.getElementById('btn-toggle-cyclones-nav');
            if (navBtn) {
                navBtn.classList.toggle('is-active', cyclonesVisible);
                navBtn.setAttribute('aria-pressed', cyclonesVisible ? 'true' : 'false');
            }
        }

        function renderCyclonesDropdown() {
            var listEl = document.getElementById('amfm-cyclones-dd-list');
            var navCount = document.getElementById('cyclone-nav-count');
            var ddCountBadge = document.getElementById('cyclones-dd-count-badge');
            var masterBtn = document.getElementById('btn-cyclones-dd-master-toggle');
            var masterTxt = document.getElementById('txt-cyclones-dd-master');
            var navBtn = document.getElementById('btn-toggle-cyclones-nav');

            if (!activeCyclonesData || activeCyclonesData.length === 0) {
                if (navCount) navCount.textContent = '0';
                if (ddCountBadge) ddCountBadge.textContent = '0';
                if (listEl) {
                    listEl.innerHTML = '<div style="text-align:center; padding:15px; color:#94a3b8; font-size:12px;">Aucun phénomène actif détecté</div>';
                }
                return;
            }

            var total = activeCyclonesData.length;
            var visibleCount = activeCyclonesData.filter(function(st) { return !hiddenStorms.has(getStormKey(st)); }).length;
            if (navCount) navCount.textContent = (visibleCount === total) ? String(total) : (visibleCount + '/' + total);
            if (ddCountBadge) {
                ddCountBadge.textContent = (visibleCount === total) ? String(total) : (visibleCount + ' / ' + total);
                ddCountBadge.title = visibleCount + ' phénomène(s) visible(s) sur ' + total;
            }
            if (masterBtn) {
                masterBtn.classList.toggle('is-active', cyclonesVisible);
                if (masterTxt) masterTxt.textContent = cyclonesVisible ? 'Actifs' : 'Masqués';
            }
            if (navBtn) {
                navBtn.classList.toggle('is-active', cyclonesVisible);
                navBtn.setAttribute('aria-pressed', cyclonesVisible ? 'true' : 'false');
            }

            if (!listEl) return;
            listEl.innerHTML = '';

            for (var i = 0; i < activeCyclonesData.length; i++) {
                var s = activeCyclonesData[i];
                var sKey = getStormKey(s);
                var isHidden = hiddenStorms.has(sKey);
                var isInvest = (s.type === 'invest');
                var cName = getCleanStormName(s, false);

                var item = document.createElement('div');
                item.className = 'amfm-cyclones-dd-item' + (isHidden ? ' is-storm-hidden' : '');
                item.dataset.stormKey = sKey;

                var isTyphoon = (s.basin === 'pacifique_ouest' || (s.category && s.category.indexOf('Typhon') !== -1));
                var isHurricane = (s.classification === 'HU' || (s.category && s.category.indexOf('Ouragan') !== -1) || (s.basin === 'pacifique_est' && !isInvest));
                var isStorm = (s.category && (s.category.indexOf('Tempête') !== -1 || s.category.indexOf('Tropical Storm') !== -1));
                var badgeLabel = isInvest ? '🟡 INVEST' : (isTyphoon ? '🌀 TYPHON' : (isHurricane ? '🔴 OURAGAN' : (isStorm ? '🟢 TEMPÊTE' : '🔴 CYCLONE')));
                var badgeClass = isInvest ? 'status-invest' : 'status-cyclone';
                var windOrProb = isInvest ? (s.probability || 'En surveillance') : ('💨 ' + (s.wind_kmh || 0) + ' km/h');
                var categoryStr = s.category || (isInvest ? 'Zone perturbée en surveillance' : 'Dépression tropicale');
                var sourceStr = s.source || 'NOAA / NHC';
                var basinLabel = 'Monde';
                if (s.basin === 'pacifique_ouest') basinLabel = '🌊 Pacifique Ouest';
                else if (s.basin === 'pacifique_est') basinLabel = '🌊 Pacifique Est';
                else if (s.basin === 'pacifique_sud') basinLabel = '🌊 Pacifique Sud';
                else if (s.basin === 'antilles') basinLabel = '🏝️ Atlantique';
                else if (s.basin === 'ocean_indien') basinLabel = '🇷🇪 Océan Indien';
                else if (s.basin === 'ocean_indien_nord') basinLabel = '🇮🇳 Océan Indien Nord';

                item.innerHTML =
                    '<label class="amfm-cyclones-dd-toggle-wrap" title="' + (isHidden ? 'Afficher sur la carte' : 'Masquer de la carte') + '">' +
                        '<input type="checkbox" class="amfm-cyclones-dd-cb"' + (!isHidden ? ' checked' : '') + '>' +
                        '<span class="amfm-cyclones-dd-eye"><i class="fa-solid ' + (isHidden ? 'fa-eye-slash' : 'fa-eye') + '"></i></span>' +
                    '</label>' +
                    '<div class="amfm-cyclones-dd-info" title="Cliquer pour centrer et zoomer sur ' + cName + '">' +
                        '<div class="amfm-cyclones-dd-line1">' +
                            '<span class="amfm-cyclones-dd-badge-status ' + badgeClass + '">' + badgeLabel + '</span>' +
                            '<span class="amfm-cyclones-dd-name">' + cName + '</span>' +
                            '<span class="amfm-cyclones-dd-wind">' + windOrProb + '</span>' +
                        '</div>' +
                        '<div class="amfm-cyclones-dd-line2">' +
                            '<span class="amfm-cyclones-dd-cat" title="' + categoryStr + '">' + categoryStr + '</span>' +
                            '<span class="amfm-cyclones-dd-source" title="' + basinLabel + ' • Source : ' + sourceStr + '">' + basinLabel + '</span>' +
                        '</div>' +
                    '</div>' +
                    '<button type="button" class="amfm-cyclones-dd-btn-focus" title="Centrer et zoomer sur la carte">' +
                        '<i class="fa-solid fa-crosshairs"></i>' +
                    '</button>';

                // Clic sur la case à cocher / œil
                (function(storm, k) {
                    var cb = item.querySelector('.amfm-cyclones-dd-cb');
                    var wrap = item.querySelector('.amfm-cyclones-dd-toggle-wrap');
                    if (wrap) {
                        wrap.addEventListener('click', function(e) {
                            e.stopPropagation();
                        });
                    }
                    if (cb) {
                        cb.addEventListener('change', function(e) {
                            e.stopPropagation();
                            if (this.checked) {
                                hiddenStorms.delete(k);
                            } else {
                                hiddenStorms.add(k);
                            }
                            syncCycloneVisibilityUI();
                            scheduleRender();
                            checkCycloneAnimation();
                        });
                    }
                })(s, sKey);

                // Clic sur l'info ou le bouton focus pour centrer et zoomer
                (function(storm, k) {
                    var infoEl = item.querySelector('.amfm-cyclones-dd-info');
                    var focusBtn = item.querySelector('.amfm-cyclones-dd-btn-focus');
                    var handleFocus = function(e) {
                        e.stopPropagation();
                        if (hiddenStorms.has(k)) {
                            hiddenStorms.delete(k);
                            syncCycloneVisibilityUI();
                            scheduleRender();
                        }
                        focusOnCyclone(storm);
                        var cWrap = document.getElementById('amfm-cyclones-wrap');
                        if (cWrap) cWrap.classList.remove('open');
                    };
                    if (infoEl) infoEl.addEventListener('click', handleFocus);
                    if (focusBtn) focusBtn.addEventListener('click', handleFocus);
                })(s, sKey);

                listEl.appendChild(item);
            }
        }

        function initCycloneTracker() {
            var bar = document.getElementById('cyclone-alert-bar');
            var container = document.getElementById('cyclone-items');
            if (!bar || !container) return;

            // Câblage des événements du menu déroulant dropdown
            var ddMenu = document.getElementById('amfm-cyclones-dropdown');
            if (ddMenu) {
                ddMenu.addEventListener('click', function(e) {
                    e.stopPropagation();
                });
            }

            var masterBtn = document.getElementById('btn-cyclones-dd-master-toggle');
            if (masterBtn) {
                masterBtn.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    cyclonesVisible = !cyclonesVisible;
                    syncCycloneVisibilityUI();
                    checkCycloneAnimation();
                    scheduleRender();
                });
            }

            var btnShowAll = document.getElementById('btn-cyclones-dd-show-all');
            if (btnShowAll) {
                btnShowAll.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    hiddenStorms.clear();
                    syncCycloneVisibilityUI();
                    checkCycloneAnimation();
                    scheduleRender();
                });
            }

            var btnHideAll = document.getElementById('btn-cyclones-dd-hide-all');
            if (btnHideAll) {
                btnHideAll.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (activeCyclonesData) {
                        activeCyclonesData.forEach(function(st) {
                            hiddenStorms.add(getStormKey(st));
                        });
                    }
                    syncCycloneVisibilityUI();
                    checkCycloneAnimation();
                    scheduleRender();
                });
            }

            var chkCone = document.getElementById('chk-cyclones-dd-cone');
            if (chkCone) {
                chkCone.checked = cycloneConeVisible;
                chkCone.addEventListener('change', function(e) {
                    e.stopPropagation();
                    cycloneConeVisible = chkCone.checked;
                    if (btnToggleCycloneCone) {
                        btnToggleCycloneCone.classList.toggle('is-active', cycloneConeVisible);
                        btnToggleCycloneCone.classList.toggle('is-off', !cycloneConeVisible);
                    }
                    scheduleRender();
                });
            }

            var chkTracks = document.getElementById('chk-cyclones-dd-tracks');
            if (chkTracks) {
                chkTracks.checked = cycloneTracksVisible;
                chkTracks.addEventListener('change', function(e) {
                    e.stopPropagation();
                    cycloneTracksVisible = chkTracks.checked;
                    if (btnToggleCycloneTracks) {
                        btnToggleCycloneTracks.classList.toggle('is-active', cycloneTracksVisible);
                        btnToggleCycloneTracks.classList.toggle('is-off', !cycloneTracksVisible);
                    }
                    scheduleRender();
                });
            }

            var btnOpenModal = document.getElementById('btn-cyclones-dd-open-modal');
            if (btnOpenModal) {
                btnOpenModal.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    var cWrap = document.getElementById('amfm-cyclones-wrap');
                    if (cWrap) cWrap.classList.remove('open');
                    openCyclonesModal();
                });
            }

            function updateSelectorsWithStorms(storms) {
                if (!storms || !storms.length) return;
                var basinMap = {};
                for (var i = 0; i < storms.length; i++) {
                    var s = storms[i];
                    var b = s.basin || '';
                    if (!basinMap[b]) basinMap[b] = [];
                    basinMap[b].push(getCleanStormName(s));
                }

                var selRegion = document.getElementById('select-region');
                if (selRegion) {
                    var optPo = selRegion.querySelector('option[value="pacifique_ouest"]');
                    var poStorms = basinMap['pacifique_ouest'] || [];
                    if (optPo) {
                        optPo.textContent = '🌀 Pacifique Ouest : Typhons (Philippines • Japon • Asie)' + (poStorms.length ? ' • 🔴 ' + poStorms.join(', ') : '');
                    }
                    var optPe = selRegion.querySelector('option[value="pacifique_est"]');
                    var peStorms = basinMap['pacifique_est'] || [];
                    if (optPe) {
                        optPe.textContent = '🌀 Pacifique Est : Ouragans (Mexique • Hawaï)' + (peStorms.length ? ' • 🔴 ' + peStorms.join(', ') : '');
                    }
                    var optPs = selRegion.querySelector('option[value="pacifique_sud"]');
                    var psStorms = basinMap['pacifique_sud'] || [];
                    if (optPs) {
                        optPs.textContent = '🌀 Pacifique Sud : Cyclones (Nouv.-Calédonie • Fidji)' + (psStorms.length ? ' • 🔴 ' + psStorms.join(', ') : '');
                    }
                    var optNio = selRegion.querySelector('option[value="ocean_indien_nord"]');
                    var nioStorms = basinMap['ocean_indien_nord'] || [];
                    if (optNio) {
                        optNio.textContent = '🇮🇳 Océan Indien Nord (Bengale • Mer d\'Arabie)' + (nioStorms.length ? ' • 🔴 ' + nioStorms.join(', ') : '');
                    }
                    var optAnt = selRegion.querySelector('option[value="antilles"]');
                    var antStorms = basinMap['antilles'] || [];
                    if (optAnt) {
                        optAnt.textContent = '🏝️ Atlantique & Caraïbes (Ouragans)' + (antStorms.length ? ' • 🔴 ' + antStorms.join(', ') : '');
                    }
                    var optIo = selRegion.querySelector('option[value="ocean_indien"]');
                    var ioStorms = basinMap['ocean_indien'] || [];
                    if (optIo) {
                        optIo.textContent = '🇷🇪 Océan Indien Sud-Ouest (Réunion • Madagascar)' + (ioStorms.length ? ' • 🔴 ' + ioStorms.join(', ') : '');
                    }
                }

                var selModel = document.getElementById('select-model');
                if (selModel) {
                    ['gfs_pacifique_ouest', 'ifs_pacifique_ouest', 'aifs_pacifique_ouest'].forEach(function(m) {
                        var opt = selModel.querySelector('option[value="' + m + '"]');
                        var po = basinMap['pacifique_ouest'] || [];
                        if (opt && po.length) {
                            var base = opt.textContent.split(' • 🔴')[0];
                            opt.textContent = base + ' • 🔴 ' + po.join(', ');
                        }
                    });
                    ['gfs_pacifique_est', 'ifs_pacifique_est', 'aifs_pacifique_est'].forEach(function(m) {
                        var opt = selModel.querySelector('option[value="' + m + '"]');
                        var pe = basinMap['pacifique_est'] || [];
                        if (opt && pe.length) {
                            var base = opt.textContent.split(' • 🔴')[0];
                            opt.textContent = base + ' • 🔴 ' + pe.join(', ');
                        }
                    });
                    ['gfs_pacifique_sud', 'ifs_pacifique_sud', 'aifs_pacifique_sud'].forEach(function(m) {
                        var opt = selModel.querySelector('option[value="' + m + '"]');
                        var ps = basinMap['pacifique_sud'] || [];
                        if (opt && ps.length) {
                            var base = opt.textContent.split(' • 🔴')[0];
                            opt.textContent = base + ' • 🔴 ' + ps.join(', ');
                        }
                    });
                }
            }

            function processCycloneData(data) {
                if (!data || !data.storms || data.storms.length === 0) {
                    bar.style.display = 'none';
                    renderCyclonesDropdown();
                    return;
                }
                activeCyclonesData = data.storms;
                window.activeCyclonesData = activeCyclonesData;
                container.innerHTML = '';
                renderCyclonesDropdown();
                updateSelectorsWithStorms(data.storms);

                // 1. Bouton "Tous les phénomènes (N)" dans le bandeau
                var allBtn = document.getElementById('btn-open-cyclones-modal');
                if (allBtn) {
                    allBtn.onclick = function(e) {
                        e.preventDefault();
                        openCyclonesModal();
                    };
                }
                var titleEl = bar.querySelector('.cyclone-title');
                if (titleEl) {
                    titleEl.style.cursor = 'pointer';
                    titleEl.onclick = function(e) {
                        e.preventDefault();
                        openCyclonesModal();
                    };
                }
                var navBtn = document.getElementById('amfm-btn-cyclones-modal');
                if (navBtn) {
                    navBtn.onclick = function(e) {
                        e.preventDefault();
                        openCyclonesModal();
                    };
                }
                var countBadge = document.getElementById('cyclone-total-count');
                if (countBadge) countBadge.textContent = String(data.storms.length);

                // 2. Pastilles horizontales dans le bandeau ticker avec bouton œil individuel
                for (var i = 0; i < data.storms.length; i++) {
                    var s = data.storms[i];
                    var sKey = getStormKey(s);
                    var isHidden = hiddenStorms.has(sKey);
                    var pill = document.createElement('button');
                    pill.type = 'button';
                    pill.dataset.stormKey = sKey;
                    var isInvest = (s.type === 'invest');
                    var cName = getCleanStormName(s, false);
                    pill.className = (isInvest ? 'cyclone-pill cyclone-pill-invest' : 'cyclone-pill') + (isHidden ? ' is-storm-hidden' : '');
                    if (isInvest) {
                        pill.innerHTML = '🟡 <strong>' + cName + '</strong> (' + (s.probability || 'En surveillance') + ')';
                        pill.title = 'Surveillance INVEST : ' + cName + ' — ' + (s.probability || '') + ' (Bassin ' + s.basin + ') — Cliquer pour centrer';
                    } else {
                        pill.innerHTML = '🔴 <strong>' + cName + '</strong> (' + s.category + ' • ' + s.wind_kmh + ' km/h)';
                        pill.title = 'Cyclone Actif : ' + cName + ' — ' + s.category + ' (Bassin ' + s.basin + ') — Cliquer pour centrer';
                    }

                    // Bouton œil individuel
                    var eyeSpan = document.createElement('span');
                    eyeSpan.className = 'cyclone-pill-eye';
                    eyeSpan.innerHTML = '<i class="fa-solid ' + (isHidden ? 'fa-eye-slash' : 'fa-eye') + '"></i>';
                    eyeSpan.title = isHidden ? 'Afficher ce phénomène sur la carte' : 'Masquer ce phénomène sur la carte';
                    (function(storm) {
                        eyeSpan.addEventListener('click', function(ev) {
                            ev.preventDefault();
                            ev.stopPropagation();
                            var k = getStormKey(storm);
                            if (hiddenStorms.has(k)) {
                                hiddenStorms.delete(k);
                            } else {
                                hiddenStorms.add(k);
                            }
                            syncCycloneVisibilityUI();
                            scheduleRender();
                            checkCycloneAnimation();
                        });
                    })(s);
                    pill.appendChild(eyeSpan);

                    (function(storm) {
                        pill.addEventListener('click', function(e) {
                            e.preventDefault();
                            focusOnCyclone(storm);
                        });
                    })(s);
                    container.appendChild(pill);
                }
                var closeBtn = document.getElementById('cyclone-close-btn');
                if (closeBtn) {
                    closeBtn.onclick = function() {
                        bar.style.display = 'none';
                    };
                }
                bar.style.display = 'flex';
                scheduleRender();
                checkCycloneAnimation();

                // 3. Paramètre direct dans l'URL (?cyclone=lowell ou ?cyclone=ep122026)
                if (urlInitParams && typeof urlInitParams.get === 'function') {
                    var initC = urlInitParams.get('cyclone');
                    if (initC && activeCyclonesData && activeCyclonesData.length > 0) {
                        var q = initC.toLowerCase();
                        var match = activeCyclonesData.find(function(st) {
                            return (st.id && st.id.toLowerCase() === q) || (st.name && st.name.toLowerCase().indexOf(q) !== -1);
                        });
                        if (match) {
                            window.setTimeout(function() { focusOnCyclone(match); }, 250);
                        }
                    }
                }
            }

            fetch('cyclones_actifs.json?t=' + Date.now())
                .then(function(r) { return r.ok ? r.json() : null; })
                .then(function(data) {
                    if (data) {
                        processCycloneData(data);
                    } else {
                        fetch('output/cyclones_actifs.json?t=' + Date.now())
                            .then(function(r2) { return r2.ok ? r2.json() : null; })
                            .then(function(data2) { processCycloneData(data2); })
                            .catch(function(err) { console.warn('Cyclone Tracker Fallback :', err); });
                    }
                })
                .catch(function(err) {
                    fetch('output/cyclones_actifs.json?t=' + Date.now())
                        .then(function(r2) { return r2.ok ? r2.json() : null; })
                        .then(function(data2) { processCycloneData(data2); })
                        .catch(function(err2) { console.warn('Cyclone Tracker :', err, err2); });
                });
        }

        function getBasinLabel(basin) {
            var labels = {
                pacifique_est: '🌊 Pacifique Nord-Est & Hawaï',
                pacifique_ouest: '🌀 Pacifique Ouest & Asie (Typhons)',
                pacifique_sud: '🏝️ Pacifique Sud & Océanie',
                ocean_indien: '🇷🇪 Océan Indien Sud-Ouest (Réunion • Maurice)',
                ocean_indien_nord: '🇮🇳 Océan Indien Nord (Bengale • Mer d\'Arabie)',
                antilles: '🏝️ Arc Antillais & Atlantique Tropical',
                etats_unis: '🇺🇸 États-Unis & Golfe du Mexique'
            };
            return labels[basin] || basin;
        }

        function openCyclonesModal() {
            var modal = document.getElementById('amfm-modal-cyclones');
            if (!modal) return;

            var statsContainer = document.getElementById('cyclones-modal-stats');
            var listContainer = document.getElementById('cyclones-modal-list');

            if (!activeCyclonesData || activeCyclonesData.length === 0) {
                if (listContainer) {
                    listContainer.innerHTML = '<div class="amfm-modal-empty">Aucun phénomène cyclonique actif identifié pour le moment.</div>';
                }
                modal.style.display = 'flex';
                return;
            }

            var cyclonesCount = activeCyclonesData.filter(function(s) { return s.type === 'cyclone'; }).length;
            var investsCount = activeCyclonesData.filter(function(s) { return s.type === 'invest'; }).length;

            var allHidden = activeCyclonesData.length > 0 && activeCyclonesData.every(function(st) { return hiddenStorms.has(getStormKey(st)); });
            if (statsContainer) {
                statsContainer.innerHTML =
                    '<div class="amfm-stat-pill"><strong>' + activeCyclonesData.length + '</strong> Phénomènes totaux</div>' +
                    '<div class="amfm-stat-pill stat-cyclone">🔴 <strong>' + cyclonesCount + '</strong> Cyclone(s) &amp; Ouragan(s)</div>' +
                    '<div class="amfm-stat-pill stat-invest">🟡 <strong>' + investsCount + '</strong> INVEST(s) sous surveillance</div>' +
                    '<div class="amfm-cyclones-stats-actions">' +
                        '<button type="button" class="amfm-btn-cyclones-toggle-all" id="btn-cyclones-modal-toggle-all">' +
                            '<i class="fa-solid ' + (allHidden ? 'fa-eye' : 'fa-eye-slash') + '"></i> ' + (allHidden ? 'Tout afficher sur la carte' : 'Tout masquer sur la carte') +
                        '</button>' +
                    '</div>';
                var btnToggleAll = document.getElementById('btn-cyclones-modal-toggle-all');
                if (btnToggleAll) {
                    btnToggleAll.onclick = function(e) {
                        e.preventDefault();
                        if (allHidden) {
                            hiddenStorms.clear();
                        } else {
                            activeCyclonesData.forEach(function(st) { hiddenStorms.add(getStormKey(st)); });
                        }
                        syncCycloneVisibilityUI();
                        openCyclonesModal();
                        scheduleRender();
                        checkCycloneAnimation();
                    };
                }
            }

            if (listContainer) {
                listContainer.innerHTML = '';
                for (var i = 0; i < activeCyclonesData.length; i++) {
                    var s = activeCyclonesData[i];
                    var sKey = getStormKey(s);
                    var isHidden = hiddenStorms.has(sKey);
                    var isInvest = (s.type === 'invest');
                    var card = document.createElement('div');
                    card.className = 'amfm-cyclone-card ' + (isInvest ? 'is-invest' : 'is-cyclone') + (isHidden ? ' is-storm-hidden' : '');
                    card.dataset.stormKey = sKey;

                    var lat = Number(s.lat !== undefined ? s.lat : s.latitude);
                    var lon = Number(s.lon !== undefined ? s.lon : s.longitude);
                    var coordsStr = Number.isFinite(lat) && Number.isFinite(lon) ?
                        (Math.abs(lat).toFixed(1) + '°' + (lat >= 0 ? 'N' : 'S') + ' · ' + Math.abs(lon).toFixed(1) + '°' + (lon >= 0 ? 'E' : 'O')) : 'En mer';

                    var html =
                        '<div class="amfm-cyclone-card-header">' +
                            '<div class="amfm-cyclone-name-group">' +
                                '<span class="amfm-cyclone-status-badge">' + (isInvest ? '🟡 INVEST' : '🔴 CYCLONE') + '</span>' +
                                '<h3 class="amfm-cyclone-name">' + getCleanStormName(s, false) + '</h3>' +
                            '</div>' +
                            '<div style="display:inline-flex; align-items:center; gap:6px;">' +
                                '<span class="amfm-cyclone-cat-badge">' + s.category + '</span>' +
                                '<button type="button" class="amfm-btn-storm-eye' + (isHidden ? ' is-hidden' : '') + '" data-storm-key="' + sKey + '" title="' + (isHidden ? 'Afficher ce phénomène sur la carte' : 'Masquer ce phénomène sur la carte') + '">' +
                                    '<i class="fa-solid ' + (isHidden ? 'fa-eye-slash' : 'fa-eye') + '"></i> <span>' + (isHidden ? 'Masqué' : 'Visible') + '</span>' +
                                '</button>' +
                            '</div>' +
                        '</div>' +
                        '<div class="amfm-cyclone-grid">' +
                            '<div class="amfm-cyclone-data-item"><span class="amfm-data-label">Vents soutenus</span><span class="amfm-data-val">💨 ' + (s.wind_kmh || 0) + ' km/h</span></div>' +
                            '<div class="amfm-cyclone-data-item"><span class="amfm-data-label">Pression min.</span><span class="amfm-data-val">⏱️ ' + (s.pressure_hpa || 1010) + ' hPa</span></div>' +
                            '<div class="amfm-cyclone-data-item"><span class="amfm-data-label">Coordonnées</span><span class="amfm-data-val">📍 ' + coordsStr + '</span></div>' +
                            '<div class="amfm-cyclone-data-item"><span class="amfm-data-label">Déplacement</span><span class="amfm-data-val">🧭 ' + (s.movement || 'Suivi actif') + '</span></div>' +
                            '<div class="amfm-cyclone-data-item amfm-grid-col2"><span class="amfm-data-label">Bassin géographique</span><span class="amfm-data-val">' + getBasinLabel(s.basin) + '</span></div>' +
                            '<div class="amfm-cyclone-data-item amfm-grid-col2"><span class="amfm-data-label">Source officielle</span><span class="amfm-data-val">📡 ' + (s.source || 'NOAA / NHC') + '</span></div>' +
                        '</div>' +
                        '<div class="amfm-cyclone-card-footer">' +
                            '<button type="button" class="amfm-btn-cyclone-focus" data-storm-idx="' + i + '">' +
                                '<i class="fa-solid fa-crosshairs"></i> Centrer et zoomer sur la carte' +
                            '</button>' +
                        '</div>';

                    card.innerHTML = html;

                    var eyeBtn = card.querySelector('.amfm-btn-storm-eye');
                    if (eyeBtn) {
                        (function(storm) {
                            eyeBtn.addEventListener('click', function(ev) {
                                ev.preventDefault();
                                ev.stopPropagation();
                                var k = getStormKey(storm);
                                if (hiddenStorms.has(k)) {
                                    hiddenStorms.delete(k);
                                } else {
                                    hiddenStorms.add(k);
                                }
                                syncCycloneVisibilityUI();
                                scheduleRender();
                                checkCycloneAnimation();
                            });
                        })(s);
                    }

                    (function(storm) {
                        card.style.cursor = 'pointer';
                        card.addEventListener('click', function(e) {
                            e.preventDefault();
                            closeCyclonesModal();
                            focusOnCyclone(storm);
                        });
                    })(s);

                    listContainer.appendChild(card);
                }
            }

            modal.style.display = 'flex';
        }

        function closeCyclonesModal() {
            var modal = document.getElementById('amfm-modal-cyclones');
            if (modal) modal.style.display = 'none';
        }

        window.openCyclonesModal = openCyclonesModal;
        window.closeCyclonesModal = closeCyclonesModal;

        function getStormTargetRegion(storm) {
            var lat = Number(storm.lat !== undefined ? storm.lat : storm.latitude);
            var lon = Number(storm.lon !== undefined ? storm.lon : storm.longitude);
            var basin = String(storm.basin || '').toLowerCase();

            // 1. Détection prioritaire par coordonnées géographiques exactes
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
                // Bassin Pacifique Est & Hawaï (-180° à -100°O, 0°N à 45°N)
                if (lon >= -180 && lon <= -100 && lat >= 0 && lat <= 45) {
                    return 'pacifique_est';
                }
                // Bassin États-Unis & Golfe du Mexique (-128° à -66°O, 23°N à 52°N)
                if (lat >= 23 && ((lon >= -128 && lon < -75) || (lon >= -75 && lon <= -66 && lat > 32))) {
                    return 'etats_unis';
                }
                // Bassin Arc Antillais & Atlantique Tropical (-75° à -20°O, 5°N à 33°N)
                if (lon >= -75 && lon <= -20 && lat >= 5 && lat <= 33) {
                    return 'antilles';
                }
                // Caraïbes occidentales (< -75°O et lat < 23°N)
                if (lon >= -95 && lon < -75 && lat >= 8 && lat < 23) {
                    return 'antilles';
                }
                // Océan Indien Sud-Ouest (Madagascar • Réunion • Maurice : lat < 0, 35° à 85°E)
                if (lat < 0 && lon >= 35 && lon <= 85) {
                    return 'ocean_indien';
                }
                // Océan Indien Nord (Golfe du Bengale • Mer d'Arabie • Inde : lat >= 0, 50° à 100°E)
                if (lat >= 0 && lon >= 50 && lon <= 100) {
                    return 'ocean_indien_nord';
                }
                // Pacifique Sud & Océanie (lat < 0, lon >= 125 ou lon <= -170)
                if (lat < 0 && (lon >= 125 || lon <= -170)) {
                    return 'pacifique_sud';
                }
                // Pacifique Ouest & Asie (Typhons Chine • Japon • Philippines : lat >= 0, 100° à 180°E)
                if (lat >= 0 && lon >= 100 && lon <= 180) {
                    return 'pacifique_ouest';
                }
            }

            // 2. Fallback par code ou nom de bassin
            if (basin === 'etats_unis' || basin === 'usa' || basin === 'conus') return 'etats_unis';
            if (basin === 'ep' || basin === 'cp' || basin === 'pacifique_est') return 'pacifique_est';
            if (basin === 'wp' || basin === 'pacifique_ouest') return 'pacifique_ouest';
            if (basin === 'sp' || basin === 'sh' || basin === 'pacifique_sud') return 'pacifique_sud';
            if (basin === 'io' || basin === 'swio' || basin === 'ocean_indien') return 'ocean_indien';
            if (basin === 'nio' || basin === 'ocean_indien_nord') return 'ocean_indien_nord';
            if (basin === 'al' || basin === 'caraibes' || basin === 'antilles') return 'antilles';

            return 'antilles';
        }

        function focusOnCyclone(storm) {
            if (!storm) return;
            closeCyclonesModal();
            var cyclonesWrap = document.getElementById('amfm-cyclones-wrap');
            if (cyclonesWrap) cyclonesWrap.classList.remove('open');

            var k = getStormKey(storm);
            if (hiddenStorms.has(k)) {
                hiddenStorms.delete(k);
                syncCycloneVisibilityUI();
            }

            var lat = Number(storm.lat !== undefined ? storm.lat : storm.latitude);
            var lon = Number(storm.lon !== undefined ? storm.lon : storm.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

            var targetRegion = getStormTargetRegion(storm);

            // Basculer sur vent si le paramètre actuel est spécifique à la France
            if (currentLayer === 'temperature_max_24h' || currentLayer === 'temperature_min_24h') {
                currentLayer = 'vent';
                var dSel = document.getElementById('direct-layer-select');
                if (dSel) dSel.value = 'vent';
            }

            var isAifs = (currentModel && currentModel.indexOf('aifs') !== -1 && currentModel !== 'aifs_france');
            var targetModel = (isAifs ? 'aifs_' : 'gfs_') + targetRegion;

            var focus = {
                latitude: lat,
                longitude: lon,
                scale: 3.2,
                isCyclone: true
            };

            // 1. Synchroniser le menu région sur le bassin du cyclone
            var selectRegion = document.getElementById('select-region');
            if (selectRegion && targetRegion && selectRegion.querySelector('option[value="' + targetRegion + '"]')) {
                selectRegion.value = targetRegion;
            }

            // 2. Synchroniser le sélecteur de modèle
            var selectModel = document.getElementById('select-model');
            if (selectModel && selectModel.querySelector('option[value="' + targetModel + '"]')) {
                selectModel.value = targetModel;
            }

            // 3. Bascule de modèle ou centrage direct
            var currentMatchesDomain = (currentModel === ('gfs_' + targetRegion)) || (currentModel === ('aifs_' + targetRegion));
            if (!currentMatchesDomain) {
                pendingFocus = focus;
                switchModel(targetModel);
            } else {
                focusLocation(focus);
            }

            // 4. Notification d'alerte immédiate
            if (typeof setToolHint === 'function') {
                var cName = getCleanStormName(storm, false);
                if (storm.type === 'invest') {
                    setToolHint('🟡 Zoom direct sur ' + cName + ' (' + (storm.probability || 'En surveillance') + ')');
                } else {
                    setToolHint('🔴 Zoom direct sur ' + cName + ' (' + storm.category + ' • ' + storm.wind_kmh + ' km/h, ' + storm.pressure_hpa + ' hPa)');
                }
            }
        }

        initCycloneTracker();
        var modalClose = document.getElementById('cyclones-modal-close');
        if (modalClose) modalClose.onclick = closeCyclonesModal;
        var modal = document.getElementById('amfm-modal-cyclones');
        if (modal) {
            modal.addEventListener('click', function(e) {
                if (e.target === modal) closeCyclonesModal();
            });
        }
        window.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeCyclonesModal();
                closeWorldAlertsModal();
            }
        });

        // ── 🌍 MODULE DE SURVEILLANCE MONDIALE DES PHÉNOMÈNES EXTRÊMES (J+1 À J+16) ──
        // ── 🌍 MODULE VOLET / ONGLET MONDIAL DES EXTRÊMES (J+1 À J+16) ───────────
        // Filtré strictement sur : Cyclone, Tempête, Inondation, Orage
        var worldAlertsData = null;
        var worldAlertsFilterRisk = 'all';
        var worldAlertsFilterHorizon = 'all';
        var worldAlertsSearchQuery = '';
        var ALLOWED_WORLD_RISKS = ['cyclone', 'tempete', 'inondation', 'orage'];

        function initWorldAlerts() {
            function processWorldAlertsData(data) {
                if (!data || !Array.isArray(data.alerts)) return;
                
                // Filtrer strictement sur les 4 catégories demandées
                var validAlerts = data.alerts.filter(function(a) {
                    return ALLOWED_WORLD_RISKS.indexOf(a.type) !== -1;
                });
                
                worldAlertsData = {
                    total_alerts: validAlerts.length,
                    alerts: validAlerts
                };

                // 1. Mettre à jour les badges de compteur (Navbar + Bandeau)
                var total = validAlerts.length;
                var countBadge = document.getElementById('world-alerts-count');
                if (countBadge) {
                    countBadge.textContent = total;
                    countBadge.style.display = total > 0 ? 'inline-block' : 'none';
                }
                var barTotalCount = document.getElementById('world-alerts-total-count');
                if (barTotalCount) {
                    barTotalCount.textContent = total;
                }
            }

            fetch('alertes_extremes_monde.json?t=' + Date.now())
                .then(function(r) { return r.ok ? r.json() : null; })
                .then(function(data) {
                    if (data) {
                        processWorldAlertsData(data);
                    } else {
                        fetch('output/alertes_extremes_monde.json?t=' + Date.now())
                            .then(function(r2) { return r2.ok ? r2.json() : null; })
                            .then(function(data2) { processWorldAlertsData(data2); })
                            .catch(function(err) { console.warn('World Alerts Fallback :', err); });
                    }
                })
                .catch(function(err) {
                    fetch('output/alertes_extremes_monde.json?t=' + Date.now())
                        .then(function(r2) { return r2.ok ? r2.json() : null; })
                        .then(function(data2) { processWorldAlertsData(data2); })
                        .catch(function(err2) { console.warn('World Alerts :', err, err2); });
                });
        }

        // ── 🎯 ATTERRISSAGE SUR LA CARTE DEPUIS L'OBSERVATOIRE DES EXTRÊMES ───
        function checkUrlDeepLink() {
            var params = urlInitParams || new URLSearchParams(window.location.search);
            if (!params) return;
            var latStr = params.get('lat');
            var lonStr = params.get('lon');
            if (!latStr || !lonStr) return;

            var lat = parseFloat(latStr);
            var lon = parseFloat(lonStr);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

            var targetModel = params.get('model') || 'gfs';
            var targetDomain = params.get('domain') || 'europe';
            var targetLayer = params.get('layer') || params.get('parametre');
            var leadHour = parseInt(params.get('lead') || params.get('lead_hour'), 10);
            var title = params.get('title') || 'Phénomène Extrême';
            var country = params.get('country') || '';
            var icon = params.get('icon') || '⚠️';

            // 1. Calque météorologique adéquat
            if (targetLayer && targetLayer !== currentLayer) {
                currentLayer = targetLayer;
                var dSel = document.getElementById('direct-layer-select');
                if (dSel && dSel.querySelector('option[value="' + targetLayer + '"]')) {
                    dSel.value = targetLayer;
                }
            }

            // 2. Coordonnées de ciblage
            var focus = {
                latitude: lat,
                longitude: lon,
                scale: 3.4,
                isCyclone: true,
                searchLabel: icon + ' ' + title + (country ? ' (' + country + ')' : '')
            };

            // 3. Bascule de modèle et positionnement sur le pas horaire
            if (currentModel !== targetModel) {
                pendingFocus = focus;
                if (Number.isFinite(leadHour)) {
                    pendingStepLead = leadHour;
                }
                var selModel = document.getElementById('select-model');
                if (selModel && selModel.querySelector('option[value="' + targetModel + '"]')) {
                    selModel.value = targetModel;
                }
                switchModel(targetModel);
            } else {
                if (Number.isFinite(leadHour)) {
                    var steps = availableSteps();
                    if (steps && steps.length > 0) {
                        var bestIdx = 0;
                        var bestDiff = 999999;
                        for (var si = 0; si < steps.length; si++) {
                            var diff = Math.abs((steps[si].lead_hour || 0) - leadHour);
                            if (diff < bestDiff) {
                                bestDiff = diff;
                                bestIdx = si;
                            }
                        }
                        renderStep(bestIdx);
                    }
                }
                focusLocation(focus);
                if (typeof dropSearchPin === 'function') {
                    dropSearchPin(lat, lon, icon + ' ' + title);
                }
            }

            // 4. Notification explicite à l'utilisateur
            if (typeof setToolHint === 'function') {
                setToolHint('🎯 ' + icon + ' ' + title + (country ? ' · ' + country : '') + (Number.isFinite(leadHour) ? ' (Échéance H+' + leadHour + ')' : ''));
            }
        }

        initWorldAlerts();
        setTimeout(checkUrlDeepLink, 150);

        // ── 🔍 MODULE DE RECHERCHE MONDIALE (Adresse, Ville, Pays) ───────────────
        function dropSearchPin(lat, lon, label) {
            var proj = projectCoords(lat, lon);
            if (!proj || proj.u < 0 || proj.u > 1 || proj.v < 0 || proj.v > 1) {
                return;
            }
            clearPinned();
            var layer = manifest && manifest.layers && manifest.layers[currentLayer] ? manifest.layers[currentLayer] : null;
            var value = null;
            var estimated = false;
            if (layer && typeof samplePalette === 'function') {
                value = samplePalette(proj.u, proj.v, layer);
                estimated = value !== null;
            }
            pinnedElement = document.createElement('div');
            pinnedElement.className = 'amfm-probe amfm-probe-pinned amfm-probe-search';

            var title = document.createElement('div');
            title.className = 'amfm-probe-search-title';
            title.innerHTML = '<i class="fa-solid fa-location-dot" style="color:#f59e0b;"></i> <span>' + (label || 'Position recherchée') + '</span>';
            pinnedElement.appendChild(title);

            if (value !== null && Number.isFinite(value)) {
                var decimals = clamp(Number(layer.decimals) || 0, 0, 2);
                var formatted = Number(value).toLocaleString('fr-FR', {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals
                });
                var strong = document.createElement('strong');
                strong.textContent = (estimated ? '≈ ' : '') + formatted + (layer.unit ? ' ' + layer.unit : '');
                var lbl = document.createElement('span');
                lbl.className = 'amfm-probe-label';
                lbl.textContent = layer.label || currentLayer;
                pinnedElement.appendChild(strong);
                pinnedElement.appendChild(lbl);
            }

            var close = document.createElement('button');
            close.type = 'button';
            close.className = 'amfm-probe-pin-close';
            close.setAttribute('aria-label', 'Retirer l’épingle');
            close.textContent = '×';
            close.addEventListener('click', function (event) {
                event.stopPropagation();
                clearPinned();
            });
            pinnedElement.appendChild(close);
            viewport.appendChild(pinnedElement);
            pinnedPoint = { u: proj.u, v: proj.v };
            positionPinned();
        }

        function isCoordsInCurrentDomain(lat, lon) {
            if (!manifest || !manifest.bounds) return false;
            var b = manifest.bounds;
            var w = Number(b.west);
            var e = Number(b.east);
            var s = Number(b.south);
            var n = Number(b.north);
            if (!Number.isFinite(w) || !Number.isFinite(e) || !Number.isFinite(s) || !Number.isFinite(n)) return false;
            var minLon = Math.min(w, e);
            var maxLon = Math.max(w, e);
            var minLat = Math.min(s, n);
            var maxLat = Math.max(s, n);
            var pLon = (maxLon > 180 && lon < 0) ? (lon + 360) : lon;
            return (lat >= minLat && lat <= maxLat && pLon >= minLon && pLon <= maxLon);
        }

        function findBestDomainForCoords(lat, lon) {
            // 1. France métropolitaine
            if (lat >= 41.2 && lat <= 51.3 && lon >= -5.2 && lon <= 9.6) {
                return { domain: 'france', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_france' : 'arpege_france' };
            }
            // 2. Arc Antillais & Caraïbes
            if (lat >= 7.0 && lat <= 32.0 && lon >= -75.0 && lon <= -30.0) {
                return { domain: 'antilles', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_antilles' : 'gfs_antilles' };
            }
            // 3. États-Unis (CONUS)
            if (lat >= 23.0 && lat <= 51.85 && lon >= -128.0 && lon <= -66.0) {
                return { domain: 'etats_unis', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_etats_unis' : 'gfs_etats_unis' };
            }
            // 4. Océan Indien Sud-Ouest (Réunion, Madagascar, Maurice)
            if (lat >= -28.5 && lat <= -8.5 && lon >= 38.0 && lon <= 74.0) {
                return { domain: 'ocean_indien', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_ocean_indien' : 'gfs_ocean_indien' };
            }
            // 5. Océan Indien Nord (Inde, Sri Lanka, Mer d'Arabie, Golfe du Bengale)
            if (lat >= 2.0 && lat <= 36.0 && lon >= 60.0 && lon <= 98.0) {
                return { domain: 'ocean_indien_nord', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_ocean_indien_nord' : 'gfs_ocean_indien_nord' };
            }
            // 6. Asie de l'Est & Pacifique Ouest (Chine, Japon, Corée, Philippines, Taïwan)
            if (lat >= 0.0 && lat <= 48.0 && lon >= 100.0 && lon <= 155.0) {
                return { domain: 'pacifique_ouest', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_pacifique_ouest' : 'gfs_pacifique_ouest' };
            }
            // 7. Pacifique Sud & Océanie (Australie, Nouvelle-Calédonie, Fidji, Samoa, Îles Cook, Polynésie)
            if (lat >= -36.0 && lat <= -8.5 && (lon >= 130.0 || lon <= -140.0)) {
                return { domain: 'pacifique_sud', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_pacifique_sud' : 'gfs_pacifique_sud' };
            }
            // 8. Pacifique Est & Hawaï
            if (lat >= 2.0 && lat <= 40.0 && ((lon >= -170.0 && lon <= -100.0) || (lon >= 190.0 && lon <= 260.0))) {
                return { domain: 'pacifique_est', model: (currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs_pacifique_est' : 'gfs_pacifique_est' };
            }
            // 9. Europe élargie (Europe, Maghreb, Proche-Orient, Atlantique Nord, Islande)
            if (lat >= 18.0 && lat <= 75.0 && lon >= -60.0 && lon <= 50.0) {
                return { domain: 'europe', model: (currentModel && currentModel.indexOf('arpege') !== -1) ? 'arpege' : ((currentModel && currentModel.indexOf('aifs') !== -1) ? 'aifs' : 'gfs') };
            }
            // Par défaut
            return { domain: 'europe', model: 'gfs' };
        }

        function landOnLocation(lat, lon, label, scale) {
            var zoomScale = scale || 3.5;
            var inCurrent = isCoordsInCurrentDomain(lat, lon);
            var focus = { latitude: lat, longitude: lon, scale: zoomScale, searchLabel: label };

            if (inCurrent) {
                focusLocation(focus);
                dropSearchPin(lat, lon, label);
                if (typeof setToolHint === 'function') {
                    setToolHint('📍 ' + label);
                }
            } else {
                var best = findBestDomainForCoords(lat, lon);
                pendingFocus = focus;
                if (typeof setToolHint === 'function') {
                    setToolHint('✈️ Navigation vers ' + label + ' (Domaine ' + best.domain.toUpperCase() + ')…');
                }
                var selectEl = document.getElementById('select-model');
                if (selectEl) {
                    selectEl.value = best.model;
                }
                switchModel(best.model);
            }
        }

        function initGlobalSearch() {
            var input = document.getElementById('amfm-search-input');
            var clearBtn = document.getElementById('amfm-search-clear');
            var dropdown = document.getElementById('amfm-search-dropdown');
            var wrapper = document.getElementById('amfm-search-wrapper');
            if (!input || !dropdown || !wrapper) return;

            var debounceTimer = null;
            var currentSelectedIndex = -1;
            var currentResults = [];

            // Raccourcis clavier universels : Ctrl+K ou "/" pour focus la recherche
            window.addEventListener('keydown', function (e) {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                    e.preventDefault();
                    input.focus();
                    input.select();
                } else if (e.key === '/' && document.activeElement !== input && (!document.activeElement || (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA'))) {
                    e.preventDefault();
                    input.focus();
                    input.select();
                }
            });

            function renderDropdown(items) {
                currentResults = items || [];
                currentSelectedIndex = -1;
                dropdown.innerHTML = '';
                if (!currentResults.length) {
                    dropdown.innerHTML = '<div class="amfm-search-hint">Aucun résultat trouvé. Précisez la ville ou le pays.</div>';
                    dropdown.style.display = 'flex';
                    return;
                }
                for (var i = 0; i < currentResults.length; i++) {
                    var it = currentResults[i];
                    var div = document.createElement('div');
                    div.className = 'amfm-search-item';
                    div.dataset.index = i;
                    div.innerHTML =
                        '<i class="fa-solid ' + (it.icon || 'fa-location-dot') + ' amfm-search-item-icon" style="color:var(--amfm-accent);"></i>' +
                        '<div class="amfm-search-item-info">' +
                            '<span class="amfm-search-item-title">' + (it.title || '') + '</span>' +
                            '<span class="amfm-search-item-sub">' + (it.subtitle || '') + '</span>' +
                        '</div>' +
                        '<span class="amfm-search-badge-domain">' + (it.domainBadge || '') + '</span>';
                    div.addEventListener('click', (function (item) {
                        return function () {
                            selectItem(item);
                        };
                    })(it));
                    dropdown.appendChild(div);
                }
                dropdown.style.display = 'flex';
            }

            function selectItem(item) {
                if (!item) return;
                input.value = item.title + (item.subtitle ? ', ' + item.subtitle : '');
                if (clearBtn) clearBtn.style.display = 'inline-flex';
                dropdown.style.display = 'none';
                landOnLocation(item.lat, item.lon, item.title, item.scale);
            }

            function executeSearch(query) {
                var q = query.trim();
                if (q.length < 2) {
                    dropdown.style.display = 'none';
                    return;
                }
                var photonUrl = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=6&lang=fr';
                fetch(photonUrl)
                    .then(function (res) {
                        if (!res.ok) throw new Error('Photon status ' + res.status);
                        return res.json();
                    })
                    .then(function (data) {
                        var items = [];
                        if (data && data.features && data.features.length) {
                            data.features.forEach(function (feat) {
                                var p = feat.properties || {};
                                var geom = feat.geometry || {};
                                var coords = geom.coordinates;
                                if (!coords || coords.length < 2) return;
                                var lon = Number(coords[0]);
                                var lat = Number(coords[1]);
                                if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

                                var title = p.housenumber ? (p.housenumber + ' ' + (p.street || p.name || '')) : (p.name || p.street || p.city || '');
                                var subParts = [];
                                if (p.postcode) subParts.push(p.postcode);
                                if (p.city && p.city !== title) subParts.push(p.city);
                                else if (p.district) subParts.push(p.district);
                                if (p.state) subParts.push(p.state);
                                if (p.country) subParts.push(p.country);
                                var subtitle = subParts.join(', ');

                                var icon = 'fa-location-dot';
                                if (p.osm_key === 'place' || p.type === 'city' || p.type === 'town') icon = 'fa-city';
                                else if (p.osm_key === 'highway' || p.street) icon = 'fa-road';
                                else if (p.osm_key === 'building' || p.osm_key === 'amenity') icon = 'fa-building';
                                else if (p.osm_value === 'country') icon = 'fa-globe';

                                var domainInfo = findBestDomainForCoords(lat, lon);
                                var domainBadge = domainInfo ? domainInfo.domain.toUpperCase().replace('_', ' ') : 'MONDE';

                                items.push({
                                    title: title || subtitle,
                                    subtitle: subtitle,
                                    lat: lat,
                                    lon: lon,
                                    icon: icon,
                                    domainBadge: domainBadge,
                                    scale: (p.osm_value === 'country') ? 1.8 : ((p.type === 'city' || p.type === 'town') ? 2.8 : 3.6)
                                });
                            });
                        }
                        if (items.length) {
                            renderDropdown(items);
                        } else {
                            fallbackOpenMeteo(q);
                        }
                    })
                    .catch(function () {
                        fallbackOpenMeteo(q);
                    });
            }

            function fallbackOpenMeteo(q) {
                var omUrl = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=6&language=fr&format=json';
                fetch(omUrl)
                    .then(function (res) { return res.json(); })
                    .then(function (data) {
                        var items = [];
                        if (data && data.results && data.results.length) {
                            data.results.forEach(function (r) {
                                var subParts = [];
                                if (r.admin1) subParts.push(r.admin1);
                                if (r.country) subParts.push(r.country);
                                var subtitle = subParts.join(', ');
                                var domainInfo = findBestDomainForCoords(r.latitude, r.longitude);
                                items.push({
                                    title: r.name,
                                    subtitle: subtitle,
                                    lat: r.latitude,
                                    lon: r.longitude,
                                    icon: 'fa-city',
                                    domainBadge: domainInfo ? domainInfo.domain.toUpperCase().replace('_', ' ') : 'MONDE',
                                    scale: 2.8
                                });
                            });
                        }
                        renderDropdown(items);
                    })
                    .catch(function () {
                        renderDropdown([]);
                    });
            }

            input.addEventListener('input', function () {
                var val = input.value;
                if (clearBtn) clearBtn.style.display = val.length ? 'inline-flex' : 'none';
                if (debounceTimer) clearTimeout(debounceTimer);
                if (val.trim().length < 2) {
                    dropdown.style.display = 'none';
                    return;
                }
                debounceTimer = setTimeout(function () {
                    executeSearch(val);
                }, 260);
            });

            input.addEventListener('keydown', function (e) {
                if (!currentResults.length || dropdown.style.display === 'none') {
                    if (e.key === 'Enter' && input.value.trim().length >= 2) {
                        e.preventDefault();
                        executeSearch(input.value);
                    }
                    return;
                }
                var itemEls = dropdown.querySelectorAll('.amfm-search-item');
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    currentSelectedIndex = (currentSelectedIndex + 1) % currentResults.length;
                    itemEls.forEach(function (el, idx) {
                        el.classList.toggle('is-selected', idx === currentSelectedIndex);
                        if (idx === currentSelectedIndex) el.scrollIntoView({ block: 'nearest' });
                    });
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    currentSelectedIndex = (currentSelectedIndex - 1 + currentResults.length) % currentResults.length;
                    itemEls.forEach(function (el, idx) {
                        el.classList.toggle('is-selected', idx === currentSelectedIndex);
                        if (idx === currentSelectedIndex) el.scrollIntoView({ block: 'nearest' });
                    });
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    var selectedIdx = currentSelectedIndex >= 0 ? currentSelectedIndex : 0;
                    if (currentResults[selectedIdx]) {
                        selectItem(currentResults[selectedIdx]);
                    }
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    dropdown.style.display = 'none';
                    input.blur();
                }
            });

            if (clearBtn) {
                clearBtn.addEventListener('click', function () {
                    input.value = '';
                    clearBtn.style.display = 'none';
                    dropdown.style.display = 'none';
                    clearPinned();
                    input.focus();
                });
            }

            document.addEventListener('click', function (e) {
                if (!wrapper.contains(e.target)) {
                    dropdown.style.display = 'none';
                }
            });
        }

        initGlobalSearch();
    }

    whenReady(function () {
        document.querySelectorAll('[data-amfm-app]').forEach(initMap);
    });
}());
