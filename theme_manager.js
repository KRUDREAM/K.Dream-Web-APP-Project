// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (3D Storybook Art Edition + Interactive Mini-Games)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';
    const SOUND_CACHE_KEY = 'krudream_festive_sound';
    const DB_THEME_KEY = 'global_theme';

    let mainAnimationFrameId = null;
    let resizeHandler = null;
    let activePhysicsEngine = null;
    let isSnowballMode = false;
    let isMotionPermissionBound = false;
    let supabaseClient = null;
    let themeSyncChannel = null;
    let themeSyncInFlight = false;
    let welcomeBubbleTimer = null;
    let pendingMountOnReady = false;

    function normalizeThemeName(themeName) {
        return String(themeName || '').trim().toLowerCase() === 'christmas' ? 'christmas' : 'standard';
    }

    function getDefaultTheme() {
        const attr = document.documentElement ? document.documentElement.getAttribute('data-default-theme') : null;
        return normalizeThemeName(attr || 'standard');
    }

    function getStoredOrDefaultTheme() {
        const cached = localStorage.getItem(THEME_CACHE_KEY);
        if (cached !== null && String(cached).trim() !== '') {
            return normalizeThemeName(cached);
        }
        return getDefaultTheme();
    }

    function setSupabaseClient(client) {
        if (client && typeof client.from === 'function') {
            supabaseClient = client;
        }
    }

    function getSupabaseClient() {
        if (supabaseClient) return supabaseClient;
        if (window.mySupabase && typeof window.mySupabase.from === 'function') {
            supabaseClient = window.mySupabase;
            return supabaseClient;
        }
        if (window.supabaseClient && typeof window.supabaseClient.from === 'function') {
            supabaseClient = window.supabaseClient;
            return supabaseClient;
        }
        if (window.supabase && typeof window.supabase.createClient === 'function') {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        }
        return supabaseClient;
    }

    // =========================================================================
    // [FEATURE 4] ระบบเสียงกล่องดนตรี (Web Audio API - No External Audio Files)
    // =========================================================================
    class FestiveSoundEngine {
        constructor() {
            this.ctx = null;
            this.enabled = localStorage.getItem(SOUND_CACHE_KEY) !== 'false';
        }

        initContext() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        toggle() {
            this.enabled = !this.enabled;
            localStorage.setItem(SOUND_CACHE_KEY, String(this.enabled));
            if (this.enabled) {
                this.playChime([523.25, 659.25, 783.99], 0.08);
            }
            return this.enabled;
        }

        playChime(frequencies = [659.25, 783.99], interval = 0.09) {
            if (!this.enabled) return;
            try {
                this.initContext();
                if (!this.ctx) return;

                const now = this.ctx.currentTime;
                frequencies.forEach((freq, idx) => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();

                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + idx * interval);

                    gain.gain.setValueAtTime(0.001, now + idx * interval);
                    gain.gain.exponentialRampToValueAtTime(0.11, now + idx * interval + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * interval + 0.45);

                    osc.connect(gain);
                    gain.connect(this.ctx.destination);

                    osc.start(now + idx * interval);
                    osc.stop(now + idx * interval + 0.48);
                });
            } catch (e) {
                // ข้ามกรณีเบราว์เซอร์บล็อกเสียงอัตโนมัติ
            }
        }

        playCharacterNote(characterKey) {
            const melodies = {
                krudream: [659.25, 659.25, 659.25],
                polarBear: [659.25, 783.99, 523.25, 587.33, 659.25],
                snowman: [698.46, 698.46, 698.46, 659.25],
                gingerbread: [783.99, 783.99, 698.46, 587.33, 523.25],
                gingerHouse: [587.33, 739.99, 880.00],
                tree: [523.25, 659.25, 783.99, 1046.50],
                wishStar: [523.25, 659.25, 783.99, 1046.50, 1318.51],
                igloo: [440.00, 554.37, 659.25],
                santa: [392.00, 523.25, 659.25, 783.99],
                giftCatch: [523.25, 659.25, 783.99, 1046.50, 1318.51],
                snowballHit: [880.00, 587.33],
                blizzard: [523.25, 659.25, 783.99, 659.25, 783.99, 1046.50]
            };
            this.playChime(melodies[characterKey] || [659.25, 783.99], 0.08);
        }
    }

    const soundEngine = new FestiveSoundEngine();

    // 1. ฉีด CSS สำหรับธีม Christmas และ Standard Blue
    if (!document.getElementById('global-festive-theme-styles')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'global-festive-theme-styles';
        styleEl.textContent = `
            /* =========================================================
               1. STANDARD BLUE THEME UPGRADE (Deep Royal & Ocean Navy)
               ========================================================= */
            html:not(.theme-christmas) .standard-banner-bg {
                background: linear-gradient(125deg, #0f172a 0%, #1e3a8a 48%, #0369a1 100%) !important;
                border: 1px solid rgba(56, 189, 248, 0.25) !important;
                box-shadow: 0 18px 38px -12px rgba(15, 23, 42, 0.35) !important;
            }
            html:not(.theme-christmas) .standard-primary-btn {
                background: linear-gradient(135deg, #1e40af 0%, #0369a1 100%) !important;
                box-shadow: 0 6px 16px -4px rgba(3, 105, 161, 0.35) !important;
            }
            html:not(.theme-christmas) .standard-primary-btn:hover {
                background: linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%) !important;
            }
            html:not(.theme-christmas) .glass-nav {
                border-bottom: 1px solid rgba(3, 105, 161, 0.18) !important;
            }
            html.dark:not(.theme-christmas) .glass-nav {
                border-bottom: 1px solid rgba(30, 58, 138, 0.45) !important;
            }

            /* =========================================================
               2. LAYERED FESTIVE ARCHITECTURE (TRUE DEPTH STACKING)
                  Layer 0 (z: 0)  : Sky backdrop, stars, aurora, mountains, far snow
                  Layer 1 (z: 10) : Page content (main, frosted glass cards)
                  Layer 2 (z: 42) : Under-nav glowing fairy lights
                  Layer 3 (z: 43) : Foreground snow, sleigh, villages, snowballs
                  Layer 4 (z: 46) : Controls bar (below nav z-50 & dropdowns)
                  Layer 5 (z: 50) : Navbar, dropdowns
                  Layer 6 (z: 10005): Gift fortune popup modal
               ========================================================= */
            #festive-bg-stage {
                position: fixed;
                inset: 0;
                pointer-events: none;
                z-index: 0;
                overflow: hidden;
            }

            #festive-bg-canvas {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                display: block;
                transition: opacity 0.45s ease;
            }

            html.theme-christmas main,
            html.theme-christmas .festive-content-layer {
                position: relative;
                z-index: 10;
            }

            #festive-stage-container {
                position: fixed;
                inset: 0;
                pointer-events: none;
                z-index: 43;
                overflow: hidden;
            }

            #festive-physics-canvas {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                display: block;
                transition: opacity 0.35s ease;
            }

            /* ขอบหิมะด้านหน้าของหมู่บ้านเพื่อให้ตัวละครดูยืนอยู่ในหิมะจริง */
            .festive-corner-snow-bank {
                position: absolute;
                bottom: -2px;
                left: 0;
                right: 0;
                height: 22px;
                pointer-events: none;
                z-index: 2;
            }

            /* แถบปุ่มควบคุมมุมขวาบน (ปาหิมะ + เสียง + เปิด/ปิดหิมะ) */
            .festive-controls-bar {
                position: fixed;
                top: var(--festive-controls-top, 96px);
                right: 14px;
                pointer-events: auto;
                z-index: 46;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .festive-pill-btn {
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 5px 11px;
                border-radius: 9999px;
                font-size: 11px;
                font-weight: 700;
                background: rgba(255, 255, 255, 0.92);
                color: #881337;
                border: 1.5px solid rgba(251, 191, 36, 0.65);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
                backdrop-filter: blur(6px);
                transition: all 0.2s ease;
            }
            .festive-pill-btn:hover {
                transform: scale(1.05);
                background: #fffbeb;
            }
            .festive-pill-btn.active-snowball {
                background: linear-gradient(135deg, #0284c7, #0369a1);
                color: #ffffff;
                border-color: #7dd3fc;
                box-shadow: 0 0 14px rgba(56, 189, 248, 0.55);
            }
            html.dark .festive-pill-btn {
                background: rgba(30, 41, 59, 0.88);
                color: #fde047;
                border-color: rgba(251, 191, 36, 0.45);
            }
            html.dark .festive-pill-btn.active-snowball {
                background: linear-gradient(135deg, #0284c7, #0ea5e9);
                color: #ffffff;
                border-color: #bae6fd;
            }
            @media (max-width: 640px) {
                .festive-controls-bar {
                    top: var(--festive-controls-top, 88px);
                    right: 8px;
                    gap: 4px;
                }
                .festive-pill-btn {
                    padding: 4px 8px;
                    font-size: 10px;
                }
            }

            /* [FEATURE 2] การ์ดป๊อปอัปคำทำนายเมื่อรับกล่องของขวัญได้ */
            .festive-fortune-modal {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%) scale(0.88);
                z-index: 10005;
                width: min(90vw, 340px);
                background: linear-gradient(145deg, #fffbeb 0%, #ffffff 55%, #fff1f2 100%);
                border: 2px solid #fbbf24;
                border-radius: 22px;
                padding: 20px 18px;
                text-align: center;
                box-shadow: 0 24px 50px -12px rgba(76, 5, 25, 0.45), 0 0 25px rgba(251, 191, 36, 0.4);
                opacity: 0;
                pointer-events: none;
                transition: all 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .festive-fortune-modal.show {
                opacity: 1;
                pointer-events: auto;
                transform: translate(-50%, -50%) scale(1);
            }
            html.dark .festive-fortune-modal {
                background: linear-gradient(145deg, #1e293b 0%, #0f172a 60%, #4c0519 100%);
                color: #f8fafc;
                border-color: #f59e0b;
            }

            /* [FEATURE 4] ขอบเกล็ดน้ำแข็ง (Frost Border) เมื่อเอาเมาส์ชี้การ์ดในธีมคริสต์มาส */
            html.theme-christmas .hitech-card:hover,
            html.theme-christmas .exam-card-hover:hover {
                border-color: #7dd3fc !important;
                box-shadow: 0 14px 32px -10px rgba(14, 116, 144, 0.25), inset 0 0 14px rgba(186, 230, 253, 0.35) !important;
            }
            html.dark.theme-christmas .hitech-card:hover,
            html.dark.theme-christmas .exam-card-hover:hover {
                border-color: #38bdf8 !important;
                box-shadow: 0 14px 32px -10px rgba(56, 189, 248, 0.28), inset 0 0 16px rgba(125, 211, 252, 0.2) !important;
            }

            /* สายไฟประดับด้านบน (Fairy Lights) */
            .festive-fairy-lights {
                position: fixed;
                top: var(--festive-nav-offset, 64px);
                left: 0;
                width: 100%;
                height: 36px;
                pointer-events: none;
                z-index: 42;
                overflow: hidden;
                filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.14));
            }
            @media (min-width: 640px) {
                .festive-fairy-lights {
                    top: var(--festive-nav-offset, 72px);
                }
            }
            .bulb-glow-gold { animation: bulbPulse 2.4s ease-in-out infinite alternate; }
            .bulb-glow-crimson { animation: bulbPulse 2.8s ease-in-out 0.6s infinite alternate; }
            .bulb-glow-emerald { animation: bulbPulse 2.6s ease-in-out 1.2s infinite alternate; }
            .bulb-glow-ice { animation: bulbPulse 3.0s ease-in-out 1.8s infinite alternate; }

            @keyframes bulbPulse {
                0% { opacity: 0.45; transform: scale(0.92); }
                100% { opacity: 1; transform: scale(1.08); }
            }

            html.dark .warm-window-glow {
                filter: drop-shadow(0 0 7px rgba(251, 191, 36, 0.95));
            }

            /* =========================================================
               ZONE A: หมู่บ้านขั้วโลกมุมซ้ายล่าง
               ========================================================= */
            .north-pole-left-village {
                position: fixed;
                bottom: 0px;
                left: 6px;
                width: 285px;
                height: 145px;
                pointer-events: none;
                z-index: 44;
                transform-origin: bottom left;
                filter: drop-shadow(0 10px 18px rgba(15, 23, 42, 0.22));
                will-change: transform;
            }
            @media (max-width: 640px) {
                .north-pole-left-village {
                    transform: scale(0.64);
                    left: 2px;
                    bottom: 0px;
                }
            }

            .igloo-group {
                pointer-events: auto;
                cursor: pointer;
                transform-origin: 62px 134px;
            }
            .igloo-group.is-open .igloo-door-glow {
                filter: drop-shadow(0 0 10px rgba(253, 224, 71, 1));
            }
            .igloo-smoke-1 { animation: smokeRise 3.2s ease-out infinite; }
            .igloo-smoke-2 { animation: smokeRise 3.2s ease-out 1.1s infinite; }
            .igloo-smoke-3 { animation: smokeRise 3.2s ease-out 2.2s infinite; }
            @keyframes smokeRise {
                0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
                30% { opacity: 0.8; }
                100% { opacity: 0; transform: translate(12px, -28px) scale(1.5); }
            }

            .polar-bear-group {
                pointer-events: auto;
                cursor: pointer;
                transform-origin: 162px 132px;
                animation: polarBearGroundedIdle 3.2s ease-in-out infinite alternate;
            }
            .polar-bear-group.is-interacting {
                animation: none !important;
            }
            @keyframes polarBearGroundedIdle {
                0% { transform: rotate(-1.5deg) scaleY(1); }
                50% { transform: rotate(1deg) scaleY(0.975); }
                100% { transform: rotate(-0.8deg) scaleY(1.015); }
            }
            .polar-bear-head {
                transform-origin: 162px 92px;
                animation: bearHeadTilt 2.4s ease-in-out infinite alternate;
            }
            @keyframes bearHeadTilt {
                0% { transform: rotate(-4deg); }
                100% { transform: rotate(5deg); }
            }

            .snowman-group {
                pointer-events: auto;
                cursor: pointer;
                transform-origin: 232px 132px;
                animation: snowmanGroundedSway 3.2s ease-in-out infinite alternate;
            }
            .snowman-group.is-interacting {
                animation: none !important;
            }
            @keyframes snowmanGroundedSway {
                0% { transform: rotate(-3deg) scaleY(0.99); }
                50% { transform: rotate(0deg) scaleY(1.02); }
                100% { transform: rotate(3.5deg) scaleY(0.99); }
            }
            .snowman-arm-wave {
                transform-origin: 244px 92px;
                animation: armWaveGentle 1.6s ease-in-out infinite alternate;
            }

            /* =========================================================
               ZONE B: ต้นคริสต์มาส 3D + บ้านขนมปังขิง + Gingerbread Man + ครูดรีม
               ========================================================= */
            .krudream-right-corner {
                position: fixed;
                bottom: 0px;
                right: 8px;
                width: 390px;
                height: 205px;
                pointer-events: none;
                z-index: 44;
                transform-origin: bottom right;
                filter: drop-shadow(0 12px 22px rgba(15, 23, 42, 0.24));
                will-change: transform;
            }
            @media (max-width: 640px) {
                .krudream-right-corner {
                    transform: scale(0.62);
                    right: 2px;
                    bottom: 0px;
                }
            }

            .corner-tree-group {
                pointer-events: auto;
                cursor: pointer;
                transform-origin: 64px 196px;
                transition: filter 0.4s ease;
            }
            .corner-tree-group.tree-glow-lv1 {
                filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.55));
            }
            .corner-tree-group.tree-glow-lv2 {
                filter: drop-shadow(0 0 16px rgba(253, 224, 71, 0.9));
            }
            .tree-star-glow {
                transform-origin: 64px 28px;
                animation: treeStarPulse 1.8s ease-in-out infinite alternate;
            }
            @keyframes treeStarPulse {
                0% { transform: scale(0.92) rotate(-4deg); opacity: 0.85; }
                100% { transform: scale(1.12) rotate(4deg); opacity: 1; }
            }
            .tree-light-blink-1 { animation: bulbPulse 1.5s ease-in-out infinite alternate; }
            .tree-light-blink-2 { animation: bulbPulse 1.8s ease-in-out 0.6s infinite alternate; }
            .tree-light-blink-3 { animation: bulbPulse 1.6s ease-in-out 1.2s infinite alternate; }

            /* [FEATURE 6] บ้านขนมปังขิงเปิดประตูได้ */
            .ginger-house-group {
                pointer-events: auto;
                cursor: pointer;
            }
            .ginger-door-leaf {
                transform-origin: 37px 74px;
                transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .ginger-house-group.door-opened .ginger-door-leaf {
                transform: scaleX(0.22);
            }
            .ginger-kitty-peek {
                opacity: 0;
                transform: translateY(8px);
                transition: all 0.35s ease;
            }
            .ginger-house-group.door-opened .ginger-kitty-peek {
                opacity: 1;
                transform: translateY(0);
            }

            .krudream-character-root {
                pointer-events: auto;
                cursor: pointer;
                transform-origin: 325px 195px;
                animation: characterGroundedBreathing 2.8s ease-in-out infinite alternate;
            }
            .krudream-character-root.is-interacting {
                animation: none !important;
            }
            @keyframes characterGroundedBreathing {
                0% { transform: scale(1.01, 0.985); }
                100% { transform: scale(0.99, 1.015); }
            }

            .kd-head-group {
                transform-origin: 325px 104px;
                animation: kdHeadSway 3.2s ease-in-out infinite alternate;
            }
            @keyframes kdHeadSway {
                0% { transform: rotate(-3.5deg); }
                100% { transform: rotate(3.5deg); }
            }
            .kd-ponytail-hair {
                transform-origin: 348px 56px;
                animation: kdPonytailSwing 2.2s ease-in-out infinite alternate;
            }
            @keyframes kdPonytailSwing {
                0% { transform: rotate(-6deg); }
                100% { transform: rotate(8deg); }
            }
            .kd-santa-pom {
                transform-origin: 300px 32px;
                animation: kdPonytailSwing 1.8s ease-in-out infinite alternate;
            }
            .kd-waving-arm {
                transform-origin: 302px 115px;
                animation: kdHandWave 1.1s cubic-bezier(0.37, 0, 0.63, 1) infinite alternate;
            }
            @keyframes kdHandWave {
                0% { transform: rotate(-16deg); }
                100% { transform: rotate(22deg); }
            }
            @keyframes armWaveGentle {
                0% { transform: rotate(-12deg); }
                100% { transform: rotate(18deg); }
            }

            .kd-speech-bubble {
                position: fixed;
                bottom: 196px;
                right: 22px;
                background: rgba(255, 255, 255, 0.97);
                color: #881337;
                border: 1.5px solid #fbbf24;
                box-shadow: 0 10px 25px -5px rgba(76, 5, 25, 0.28);
                border-radius: 16px 16px 4px 16px;
                padding: 8px 14px;
                font-size: 11.5px;
                font-weight: 700;
                white-space: nowrap;
                pointer-events: none;
                z-index: 45;
                opacity: 0;
                transform: translateY(8px) scale(0.92);
                transition: all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .kd-speech-bubble.visible {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
            .kd-speech-bubble.left-mode {
                right: auto;
                left: 22px;
                border-radius: 16px 16px 16px 4px;
                color: #0369a1;
                border-color: #38bdf8;
            }
            @media (max-width: 640px) {
                .kd-speech-bubble {
                    bottom: 126px;
                    right: 10px;
                    font-size: 10px;
                    padding: 6px 10px;
                }
                .kd-speech-bubble.left-mode {
                    right: auto;
                    left: 10px;
                }
            }

            .gingerbread-group {
                pointer-events: auto;
                cursor: pointer;
                transform-origin: 244px 165px;
                animation: gingerGroundedDance 1.6s ease-in-out infinite alternate;
            }
            .gingerbread-group.is-interacting {
                animation: none !important;
            }
            @keyframes gingerGroundedDance {
                0% { transform: rotate(-5deg) scaleY(0.98); }
                50% { transform: rotate(0deg) scaleY(1.03); }
                100% { transform: rotate(5deg) scaleY(0.98); }
            }

            /* =========================================================
               ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้า (+ ป้ายแบนเนอร์ลับ)
               ========================================================= */
            #festive-santa-sleigh {
                position: fixed;
                top: 0;
                left: 0;
                width: 455px;
                height: 135px;
                pointer-events: auto;
                cursor: pointer;
                z-index: 43;
                will-change: transform, opacity;
                filter: drop-shadow(0 12px 20px rgba(15, 23, 42, 0.35));
                opacity: 0;
            }
            #festive-santa-sleigh:active {
                filter: drop-shadow(0 0 22px rgba(251, 191, 36, 0.85));
            }
            @media (max-width: 640px) {
                #festive-santa-sleigh {
                    width: 295px;
                    height: 88px;
                }
            }

            .santa-secret-banner {
                position: absolute;
                top: 38px;
                right: calc(100% - 14px);
                display: flex;
                align-items: center;
                pointer-events: none;
                transform-origin: right center;
                animation: bannerFlutter 1.4s ease-in-out infinite alternate;
            }
            .santa-secret-banner-rope {
                width: 24px;
                height: 2px;
                background: linear-gradient(90deg, #fde047, #f59e0b);
            }
            .santa-secret-banner-flag {
                background: linear-gradient(135deg, #881337 0%, #9f1239 50%, #064e3b 100%);
                color: #fef08a;
                border: 1.5px solid #fbbf24;
                border-radius: 8px;
                padding: 5px 12px;
                font-size: 11px;
                font-weight: 800;
                white-space: nowrap;
                box-shadow: 0 6px 16px rgba(76, 5, 25, 0.4);
            }
            #festive-santa-sleigh.flying-left .santa-secret-banner-text {
                display: inline-block;
                transform: scaleX(-1);
            }
            @keyframes bannerFlutter {
                0% { transform: rotate(-2deg) translateY(0px); }
                100% { transform: rotate(2.5deg) translateY(-3px); }
            }
            @media (max-width: 640px) {
                .santa-secret-banner {
                    top: 22px;
                }
                .santa-secret-banner-flag {
                    font-size: 9px;
                    padding: 3px 8px;
                }
            }

            .reindeer-body-1 {
                transform-origin: center;
                animation: deerFloat 0.65s cubic-bezier(0.42, 0, 0.58, 1) infinite alternate;
            }
            .reindeer-body-2 {
                transform-origin: center;
                animation: deerFloat 0.65s cubic-bezier(0.42, 0, 0.58, 1) 0.2s infinite alternate;
            }
            .reindeer-body-3 {
                transform-origin: center;
                animation: deerFloat 0.65s cubic-bezier(0.42, 0, 0.58, 1) 0.4s infinite alternate;
            }
            @keyframes deerFloat {
                0% { transform: translateY(3px) rotate(-3.5deg); }
                100% { transform: translateY(-5px) rotate(3.5deg); }
            }

            .deer-front-legs {
                transform-origin: 38px 34px;
                animation: frontLegKick 0.65s ease-in-out infinite alternate;
            }
            .deer-back-legs {
                transform-origin: 18px 34px;
                animation: backLegKick 0.65s ease-in-out infinite alternate;
            }
            @keyframes frontLegKick {
                0% { transform: rotate(20deg); }
                100% { transform: rotate(-25deg); }
            }
            @keyframes backLegKick {
                0% { transform: rotate(-22deg); }
                100% { transform: rotate(24deg); }
            }

            .santa-bounce-motion {
                transform-origin: 68px 48px;
                animation: santaBob 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) infinite alternate;
            }
            @keyframes santaBob {
                0% { transform: translateY(0px) rotate(-2deg); }
                100% { transform: translateY(-3.5px) rotate(2.5deg); }
            }

            .stardust-twinkle {
                animation: starTwinkle 1.1s ease-in-out infinite alternate;
            }
            @keyframes starTwinkle {
                0% { opacity: 0.25; transform: scale(0.75); }
                100% { opacity: 1; transform: scale(1.25); }
            }

            /* =========================================================
               3. CHRISTMAS THEME PALETTE (Deep Crimson & Deep Pine)
               ========================================================= */
            html.theme-christmas body {
                background-color: #f4f7fb !important;
                background-image:
                    radial-gradient(ellipse at 12% 8%, rgba(16, 185, 129, 0.08), transparent 42%),
                    radial-gradient(ellipse at 88% 12%, rgba(136, 19, 55, 0.09), transparent 44%),
                    radial-gradient(ellipse at 50% 100%, rgba(186, 230, 253, 0.38), transparent 55%);
                background-attachment: fixed;
            }
            html.dark.theme-christmas body {
                background-color: #050a18 !important;
                background-image:
                    radial-gradient(ellipse at 15% 5%, rgba(16, 185, 129, 0.14), transparent 45%),
                    radial-gradient(ellipse at 86% 10%, rgba(159, 18, 57, 0.16), transparent 46%),
                    radial-gradient(ellipse at 50% 100%, rgba(14, 116, 144, 0.22), transparent 56%);
                background-attachment: fixed;
            }
            html.theme-christmas .glass-nav {
                background: rgba(255, 255, 255, 0.84) !important;
                border-bottom: 1.5px solid rgba(190, 24, 93, 0.28) !important;
                box-shadow: 0 8px 25px -5px rgba(88, 10, 28, 0.12) !important;
            }
            html.dark.theme-christmas .glass-nav {
                background: rgba(6, 12, 26, 0.82) !important;
                border-bottom: 1.5px solid rgba(251, 191, 36, 0.26) !important;
                box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.52) !important;
            }
            html.theme-christmas .festive-top-bar {
                background: linear-gradient(90deg, #5c0a1e 0%, #881337 30%, #b45309 50%, #064e3b 75%, #022c22 100%) !important;
            }
            html.theme-christmas .festive-banner-bg {
                background: linear-gradient(128deg, #3f0416 0%, #7f1d1d 42%, #0f4c3a 78%, #064e3b 100%) !important;
                border: 1.5px solid rgba(251, 191, 36, 0.42) !important;
                box-shadow: 0 22px 46px -14px rgba(76, 5, 25, 0.46), inset 0 1px 0 rgba(254, 240, 138, 0.3) !important;
            }
            .festive-banner-aurora {
                position: absolute;
                inset: -40% -20%;
                background:
                    radial-gradient(ellipse at 25% 30%, rgba(52, 211, 153, 0.26), transparent 52%),
                    radial-gradient(ellipse at 72% 20%, rgba(251, 191, 36, 0.22), transparent 48%),
                    radial-gradient(ellipse at 82% 85%, rgba(56, 189, 248, 0.18), transparent 45%);
                filter: blur(22px);
                animation: bannerAuroraShift 9s ease-in-out infinite alternate;
            }
            @keyframes bannerAuroraShift {
                0% { transform: translateX(-4%) translateY(0%) scale(1); opacity: 0.78; }
                100% { transform: translateX(4%) translateY(-5%) scale(1.06); opacity: 1; }
            }
            .festive-banner-snowflake {
                position: absolute;
                color: rgba(255, 255, 255, 0.24);
                font-weight: 400;
                user-select: none;
                pointer-events: none;
                animation: bannerFlakeDrift 7s ease-in-out infinite alternate;
            }
            .festive-banner-snowflake.sf-1 { top: 14%; right: 8%; font-size: 38px; animation-duration: 7.5s; }
            .festive-banner-snowflake.sf-2 { bottom: 18%; right: 24%; font-size: 24px; color: rgba(254, 240, 138, 0.32); animation-duration: 5.5s; animation-delay: 0.8s; }
            .festive-banner-snowflake.sf-3 { top: 22%; left: 48%; font-size: 20px; animation-duration: 8.5s; animation-delay: 1.4s; }
            @keyframes bannerFlakeDrift {
                0% { transform: translateY(0px) rotate(0deg); }
                100% { transform: translateY(10px) rotate(18deg); }
            }
            html.theme-christmas .hitech-card {
                background: rgba(255, 255, 255, 0.88) !important;
                backdrop-filter: blur(14px);
                -webkit-backdrop-filter: blur(14px);
                border-color: rgba(159, 18, 57, 0.20) !important;
                box-shadow: 0 12px 30px -10px rgba(15, 23, 42, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.8) !important;
            }
            html.dark.theme-christmas .hitech-card {
                background: rgba(10, 16, 32, 0.80) !important;
                backdrop-filter: blur(16px);
                -webkit-backdrop-filter: blur(16px);
                border-color: rgba(251, 191, 36, 0.16) !important;
                box-shadow: 0 14px 34px -10px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
            }
            html.theme-christmas .festive-accent-badge {
                background: linear-gradient(90deg, #7f1d1d, #92400e) !important;
                border: 1px solid rgba(251, 191, 36, 0.35);
                color: #fef3c7 !important;
            }
            html.theme-christmas .festive-cat-header {
                background: linear-gradient(90deg, rgba(136, 19, 55, 0.10), rgba(6, 78, 59, 0.10)) !important;
                border-bottom-color: rgba(159, 18, 57, 0.22) !important;
            }
            html.dark.theme-christmas .festive-cat-header {
                background: linear-gradient(90deg, rgba(76, 5, 25, 0.55), rgba(4, 47, 46, 0.50)) !important;
            }
            html.theme-christmas .festive-primary-btn {
                background: linear-gradient(135deg, #7f1d1d 0%, #881337 52%, #064e3b 100%) !important;
                border: 1px solid rgba(251, 191, 36, 0.25) !important;
                box-shadow: 0 8px 20px -4px rgba(127, 29, 29, 0.42) !important;
            }
            html.theme-christmas .festive-primary-btn:hover {
                background: linear-gradient(135deg, #991b1b 0%, #9f1239 52%, #047857 100%) !important;
            }
            html:not(.theme-christmas) .festive-only {
                display: none !important;
            }
        `;
        document.head.appendChild(styleEl);
    }

    // =========================================================================
    // CUSTOM VECTOR SVG 1: ขบวนซานต้า & กวางเรนเดียร์ 3D Soft-Shading
    // =========================================================================
    const ARTISTIC_SANTA_SLEIGH_SVG = `
        <svg viewBox="0 -22 560 165" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="sleighRichRed" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#e11d48"/>
                    <stop offset="45%" stop-color="#9f1239"/>
                    <stop offset="100%" stop-color="#4c0519"/>
                </linearGradient>
                <linearGradient id="sleighInnerVelvet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#450a0a"/>
                    <stop offset="100%" stop-color="#7f1d1d"/>
                </linearGradient>
                <linearGradient id="luxuryGold" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#b45309"/>
                    <stop offset="35%" stop-color="#fef08a"/>
                    <stop offset="70%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#92400e"/>
                </linearGradient>
                <radialGradient id="reindeerCoat3D" cx="35%" cy="25%" r="75%">
                    <stop offset="0%" stop-color="#d97706"/>
                    <stop offset="50%" stop-color="#92400e"/>
                    <stop offset="100%" stop-color="#451a03"/>
                </radialGradient>
                <radialGradient id="rudolphNoseAura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
                    <stop offset="30%" stop-color="#f87171" stop-opacity="0.95"/>
                    <stop offset="70%" stop-color="#dc2626" stop-opacity="0.45"/>
                    <stop offset="100%" stop-color="#dc2626" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="auroraTrail" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#fbbf24" stop-opacity="0"/>
                    <stop offset="50%" stop-color="#fde047" stop-opacity="0.32"/>
                    <stop offset="100%" stop-color="#fef9c3" stop-opacity="0.78"/>
                </linearGradient>
            </defs>

            <path d="M2 92 Q58 76 116 90 L116 99 Q58 88 2 102 Z" fill="url(#auroraTrail)"/>
            <path d="M16 76 Q66 64 114 76" stroke="#fde047" stroke-width="1.3" stroke-dasharray="5 5" opacity="0.75"/>

            <g class="stardust-twinkle">
                <polygon points="22,68 24,73 29,74 25,77 26,82 22,79 18,82 19,77 15,74 20,73" fill="#fde047"/>
                <circle cx="44" cy="60" r="2.2" fill="#fef08a"/>
                <circle cx="58" cy="102" r="2.4" fill="#f59e0b"/>
                <polygon points="76,56 77.5,60 82,60.5 78.5,63 79.5,67 76,64.5 72.5,67 73.5,63 70,60.5 74.5,60" fill="#fef9c3"/>
            </g>

            <!-- เลื่อนซานต้า & ซานตาคลอส -->
            <g transform="translate(86, 18)">
                <path d="M20 56 C10 36, 28 20, 48 27 C62 32, 62 50, 52 60 Z" fill="#064e3b" stroke="#34d399" stroke-width="1"/>
                <path d="M26 28 Q38 35 48 27" stroke="#fbbf24" stroke-width="2" fill="none"/>
                <g transform="rotate(-14 28 22)">
                    <rect x="22" y="16" width="14" height="13" rx="2" fill="#b45309" stroke="#fde047" stroke-width="1"/>
                    <line x1="29" y1="16" x2="29" y2="29" stroke="#fef08a" stroke-width="1.6"/>
                    <line x1="22" y1="22" x2="36" y2="22" stroke="#fef08a" stroke-width="1.6"/>
                </g>
                <g transform="rotate(10 42 20)">
                    <rect x="37" y="14" width="12" height="11" rx="2" fill="#991b1b" stroke="#fca5a5" stroke-width="0.9"/>
                    <line x1="43" y1="14" x2="43" y2="25" stroke="#fde047" stroke-width="1.4"/>
                </g>

                <g class="santa-bounce-motion">
                    <path d="M52 58 C50 38, 61 29, 75 31 C86 33, 90 45, 85 58 Z" fill="#9f1239" stroke="#fda4af" stroke-width="0.7"/>
                    <path d="M68 32 L68 58" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round"/>
                    <path d="M52 48 Q69 52 86 47" stroke="#0f172a" stroke-width="4"/>
                    <rect x="65" y="45.5" width="7" height="6" rx="1.2" stroke="#fbbf24" stroke-width="1.5" fill="#1e293b"/>
                    <circle cx="70" cy="23" r="7.2" fill="#fed7aa"/>
                    <circle cx="73.5" cy="24" r="1.6" fill="#fb7185" opacity="0.65"/>
                    <circle cx="73" cy="21.5" r="1.8" stroke="#fbbf24" stroke-width="0.85" fill="rgba(255,255,255,0.25)"/>
                    <path d="M62 24 C61 36, 79 38, 79 24 C76 27, 66 27, 62 24 Z" fill="#ffffff"/>
                    <path d="M64 26 Q70 33 77 26" stroke="#e2e8f0" stroke-width="1" fill="none"/>
                    <path d="M62 18 C63 8, 74 7, 78 16 C69 14, 53 12, 46 18 C51 20, 57 19, 62 18 Z" fill="#be123c"/>
                    <rect x="61" y="16.5" width="18" height="4" rx="2" fill="#ffffff"/>
                    <circle cx="45" cy="18.5" r="3" fill="#ffffff"/>
                    <path d="M77 37 Q86 35 93 40" stroke="#9f1239" stroke-width="5" stroke-linecap="round" fill="none"/>
                    <circle cx="94" cy="40" r="3" fill="#ffffff"/>
                </g>

                <path d="M16 48 L96 48 L88 64 L24 64 Z" fill="url(#sleighInnerVelvet)"/>
                <path d="M10 46 C18 46, 22 58, 38 58 L82 58 C95 58, 104 41, 113 36 L120 42 C111 58, 99 72, 80 72 L30 72 C14 72, 6 60, 4 49 Z" fill="url(#sleighRichRed)" stroke="url(#luxuryGold)" stroke-width="2"/>
                <path d="M24 64 Q46 69 68 62 T102 52" stroke="#fde047" stroke-width="1.4" fill="none" opacity="0.9"/>
                <path d="M6 82 L102 82 C115 82, 124 73, 122 63 C121 59, 116 59, 115 63" stroke="url(#luxuryGold)" stroke-width="3.4" stroke-linecap="round" fill="none"/>
                <path d="M34 72 L31 82 M76 72 L79 82" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>
            </g>

            <path d="M180 58 Q232 68 278 52" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M278 52 Q328 62 374 46" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M374 46 Q424 56 470 40" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85"/>

            <!-- กวางเรนเดียร์ตัวที่ 3 -->
            <g class="reindeer-body-3" transform="translate(248, 22)">
                <ellipse cx="28" cy="30" rx="16" ry="8" fill="url(#reindeerCoat3D)"/>
                <ellipse cx="27" cy="33" rx="11" ry="4" fill="#fbbf24" opacity="0.35"/>
                <path d="M12 28 L5 23 L10 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L47 13 L54 15 L45 30 Z" fill="url(#reindeerCoat3D)"/>
                <ellipse cx="52" cy="14" rx="7" ry="4.5" fill="url(#reindeerCoat3D)"/>
                <circle cx="53.5" cy="13" r="1.1" fill="#0f172a"/>
                <path d="M48 10 L44 0 M45 5 L40 3 M51 10 L54 0 M52 5 L57 3" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round"/>
                <g class="deer-back-legs">
                    <path d="M18 35 L9 49 M22 36 L16 51" stroke="#451a03" stroke-width="2.7" stroke-linecap="round"/>
                </g>
                <g class="deer-front-legs">
                    <path d="M36 35 L47 47 M40 33 L52 42" stroke="#451a03" stroke-width="2.7" stroke-linecap="round"/>
                </g>
                <line x1="39" y1="24" x2="47" y2="28" stroke="#065f46" stroke-width="3.2"/>
                <circle cx="45" cy="28.5" r="2.3" fill="#fbbf24"/>
            </g>

            <!-- กวางเรนเดียร์ตัวที่ 2 -->
            <g class="reindeer-body-2" transform="translate(344, 16)">
                <ellipse cx="28" cy="30" rx="16.5" ry="8.2" fill="url(#reindeerCoat3D)"/>
                <ellipse cx="27" cy="33" rx="11.5" ry="4.2" fill="#fbbf24" opacity="0.35"/>
                <path d="M12 28 L5 23 L10 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L47 13 L54 15 L45 30 Z" fill="url(#reindeerCoat3D)"/>
                <ellipse cx="52" cy="14" rx="7" ry="4.5" fill="url(#reindeerCoat3D)"/>
                <circle cx="53.5" cy="13" r="1.1" fill="#0f172a"/>
                <path d="M48 10 L44 0 M45 5 L40 3 M51 10 L54 0 M52 5 L57 3" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round"/>
                <g class="deer-back-legs">
                    <path d="M18 35 L9 49 M22 36 L16 51" stroke="#451a03" stroke-width="2.7" stroke-linecap="round"/>
                </g>
                <g class="deer-front-legs">
                    <path d="M36 35 L47 47 M40 33 L52 42" stroke="#451a03" stroke-width="2.7" stroke-linecap="round"/>
                </g>
                <line x1="39" y1="24" x2="47" y2="28" stroke="#991b1b" stroke-width="3.2"/>
                <circle cx="45" cy="28.5" r="2.3" fill="#fbbf24"/>
            </g>

            <!-- กวางเรนเดียร์ตัวนำหน้า (RUDOLPH) -->
            <g class="reindeer-body-1" transform="translate(440, 10)">
                <ellipse cx="28" cy="30" rx="17" ry="8.5" fill="url(#reindeerCoat3D)"/>
                <ellipse cx="27" cy="33.5" rx="12" ry="4.5" fill="#fbbf24" opacity="0.4"/>
                <path d="M11 28 L4 23 L9 31 Z" fill="#fef3c7"/>
                <path d="M39 26 L48 12 L56 14 L46 30 Z" fill="url(#reindeerCoat3D)"/>
                <ellipse cx="53" cy="14" rx="7.4" ry="4.8" fill="url(#reindeerCoat3D)"/>
                <circle cx="54.5" cy="12.8" r="1.2" fill="#0f172a"/>
                <path d="M49 10 L44 -1 M46 5 L40 3 M52 10 L55 -1 M53 5 L59 3" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="60.5" cy="14.5" r="10.5" fill="url(#rudolphNoseAura)"/>
                <circle cx="60.5" cy="14.5" r="2.8" fill="#ef4444"/>
                <circle cx="59.6" cy="13.7" r="1" fill="#ffffff"/>
                <g class="deer-back-legs">
                    <path d="M18 35 L8 50 M22 36 L16 52" stroke="#451a03" stroke-width="2.8" stroke-linecap="round"/>
                </g>
                <g class="deer-front-legs">
                    <path d="M37 35 L49 48 M41 33 L54 43" stroke="#451a03" stroke-width="2.8" stroke-linecap="round"/>
                </g>
                <line x1="40" y1="24" x2="48" y2="28" stroke="#7f1d1d" stroke-width="3.5"/>
                <circle cx="46" cy="29" r="2.6" fill="#fde047"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG 2: หมู่บ้านขั้วโลกมุมซ้ายล่าง (3D Soft-Shading & Grounded)
    // =========================================================================
    const NORTH_POLE_VILLAGE_SVG = `
        <svg viewBox="0 0 285 145" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="iglooDome3D" cx="35%" cy="25%" r="75%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="50%" stop-color="#e0f2fe"/>
                    <stop offset="85%" stop-color="#bae6fd"/>
                    <stop offset="100%" stop-color="#7dd3fc"/>
                </radialGradient>
                <linearGradient id="iglooTunnel3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#f0f9ff"/>
                    <stop offset="60%" stop-color="#bae6fd"/>
                    <stop offset="100%" stop-color="#38bdf8"/>
                </linearGradient>
                <radialGradient id="iglooWarmDoor" cx="50%" cy="60%" r="55%">
                    <stop offset="0%" stop-color="#fef9c3"/>
                    <stop offset="50%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#92400e"/>
                </radialGradient>
                <radialGradient id="snow3DFur" cx="35%" cy="28%" r="72%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="65%" stop-color="#f1f5f9"/>
                    <stop offset="90%" stop-color="#cbd5e1"/>
                    <stop offset="100%" stop-color="#94a3b8"/>
                </radialGradient>
                <linearGradient id="emeraldScarf3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#10b981"/>
                    <stop offset="55%" stop-color="#059669"/>
                    <stop offset="100%" stop-color="#064e3b"/>
                </linearGradient>
            </defs>

            <!-- ================= 1. กระท่อมน้ำแข็ง 3D (IGLOO) ================= -->
            <g class="igloo-group" id="festiveIgloo" transform="translate(6, 44)">
                <ellipse cx="62" cy="90" rx="58" ry="7" fill="rgba(14, 116, 144, 0.22)"/>

                <rect x="44" y="8" width="11" height="12" rx="2" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.2"/>
                <circle class="igloo-smoke-1" cx="49" cy="4" r="3.5" fill="rgba(255,255,255,0.88)"/>
                <circle class="igloo-smoke-2" cx="51" cy="2" r="4.5" fill="rgba(241,245,249,0.78)"/>
                <circle class="igloo-smoke-3" cx="48" cy="3" r="4" fill="rgba(224,242,254,0.68)"/>

                <path d="M10 90 C10 38, 102 38, 102 90 Z" fill="url(#iglooDome3D)" stroke="#38bdf8" stroke-width="1.2"/>
                <path d="M22 52 Q42 40 66 44" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.85"/>
                <path d="M22 60 Q56 54 90 60" stroke="#7dd3fc" stroke-width="1.2" fill="none"/>
                <path d="M13 74 Q56 68 99 74" stroke="#7dd3fc" stroke-width="1.2" fill="none"/>
                <path d="M36 46 L36 58 M56 44 L56 56 M76 46 L76 58" stroke="#7dd3fc" stroke-width="1.2"/>
                <path d="M28 60 L28 72 M48 58 L48 70 M68 58 L68 70 M86 60 L86 72" stroke="#7dd3fc" stroke-width="1.2"/>

                <path d="M72 90 C72 62, 114 62, 114 90 Z" fill="url(#iglooTunnel3D)" stroke="#0284c7" stroke-width="1.2"/>
                <path class="warm-window-glow igloo-door-glow" d="M80 90 C80 69, 106 69, 106 90 Z" fill="url(#iglooWarmDoor)"/>
                <circle cx="93" cy="63" r="5" stroke="#065f46" stroke-width="2.5" fill="none"/>
                <circle cx="93" cy="58.5" r="1.5" fill="#dc2626"/>
            </g>

            <!-- ================= 2. หมีขั้วโลก 3D (POLAR BEAR) ================= -->
            <g class="polar-bear-group" id="festivePolarBear">
                <ellipse cx="162" cy="134" rx="23" ry="5" fill="rgba(14, 116, 144, 0.22)"/>
                <rect x="146" y="112" width="11" height="20" rx="5.5" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                <rect x="167" y="112" width="11" height="20" rx="5.5" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                <ellipse cx="162" cy="102" rx="21" ry="23" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                <ellipse cx="162" cy="104" rx="12" ry="14" fill="#ffffff"/>
                <ellipse cx="142" cy="100" rx="5.5" ry="11.5" transform="rotate(18 142 100)" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                <ellipse cx="182" cy="100" rx="5.5" ry="11.5" transform="rotate(-18 182 100)" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>

                <path d="M146 84 Q162 90 178 84 L180 90 Q162 96 144 90 Z" fill="url(#emeraldScarf3D)"/>
                <path d="M168 89 L173 103 L179 101 L174 87 Z" fill="#047857"/>
                <line x1="173" y1="101" x2="178" y2="99" stroke="#fbbf24" stroke-width="1.3"/>

                <g class="polar-bear-head">
                    <circle cx="148" cy="59" r="5.8" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                    <circle cx="148" cy="59" r="2.8" fill="#fecdd3"/>
                    <circle cx="176" cy="59" r="5.8" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                    <circle cx="176" cy="59" r="2.8" fill="#fecdd3"/>

                    <ellipse cx="162" cy="71" rx="18.5" ry="15.5" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                    <circle cx="155" cy="68" r="2.2" fill="#0f172a"/>
                    <circle cx="155.8" cy="67.2" r="0.7" fill="#ffffff"/>
                    <circle cx="169" cy="68" r="2.2" fill="#0f172a"/>
                    <circle cx="169.8" cy="67.2" r="0.7" fill="#ffffff"/>
                    <circle cx="150" cy="73" r="2.6" fill="#fda4af" opacity="0.65"/>
                    <circle cx="174" cy="73" r="2.6" fill="#fda4af" opacity="0.65"/>
                    <ellipse cx="162" cy="74" rx="5.5" ry="4" fill="#f8fafc"/>
                    <ellipse cx="162" cy="72.5" rx="2.7" ry="1.9" fill="#1e293b"/>
                    <path d="M159 76 Q162 78.5 165 76" stroke="#334155" stroke-width="1.2" stroke-linecap="round" fill="none"/>
                </g>
            </g>

            <!-- ================= 3. ตุ๊กตาหิมะ 3D (SNOWMAN) ================= -->
            <g class="snowman-group" id="festiveSnowman">
                <ellipse cx="232" cy="134" rx="19" ry="4.5" fill="rgba(14, 116, 144, 0.22)"/>
                <path d="M216 94 L202 84" stroke="#78350f" stroke-width="2.3" stroke-linecap="round"/>
                <g class="snowman-arm-wave">
                    <path d="M246 94 L261 80 M255 85 L258 76" stroke="#78350f" stroke-width="2.3" stroke-linecap="round"/>
                </g>
                <circle cx="232" cy="114" r="19" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                <circle cx="232" cy="90" r="14" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                <circle cx="232" cy="86" r="1.7" fill="#1e293b"/>
                <circle cx="232" cy="93" r="1.7" fill="#1e293b"/>
                <rect x="219" y="76" width="26" height="5.5" rx="2.7" fill="#be123c"/>
                <path d="M222 81 L217 93 L223 94 L226 81 Z" fill="#991b1b"/>
                <circle cx="232" cy="65" r="11.5" fill="url(#snow3DFur)" stroke="#cbd5e1" stroke-width="0.8"/>
                <circle cx="228" cy="62" r="1.6" fill="#0f172a"/>
                <circle cx="236" cy="62" r="1.6" fill="#0f172a"/>
                <polygon points="232,64 243,66 232,67.5" fill="#f97316"/>
                <ellipse cx="232" cy="55" rx="13.5" ry="3.2" fill="#1e293b"/>
                <rect x="224" y="42" width="16" height="13" rx="1.8" fill="#0f172a"/>
                <rect x="224" y="51" width="16" height="3" fill="#be123c"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG 3: ต้นคริสต์มาส 3D + บ้านขนมปังขิง + Gingerbread Man + ครูดรีม Art 3D
    // =========================================================================
    const KRUDREAM_AND_VILLAGE_RIGHT_SVG = `
        <svg viewBox="0 0 400 205" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="treeTier3D_1" x1="0.2" y1="0" x2="0.85" y2="1">
                    <stop offset="0%" stop-color="#34d399"/>
                    <stop offset="40%" stop-color="#059669"/>
                    <stop offset="80%" stop-color="#065f46"/>
                    <stop offset="100%" stop-color="#022c22"/>
                </linearGradient>
                <linearGradient id="treeTier3D_2" x1="0.15" y1="0" x2="0.85" y2="1">
                    <stop offset="0%" stop-color="#10b981"/>
                    <stop offset="45%" stop-color="#047857"/>
                    <stop offset="100%" stop-color="#022c22"/>
                </linearGradient>
                <radialGradient id="ornamentRed3D" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stop-color="#fda4af"/>
                    <stop offset="30%" stop-color="#e11d48"/>
                    <stop offset="80%" stop-color="#881337"/>
                    <stop offset="100%" stop-color="#4c0519"/>
                </radialGradient>
                <radialGradient id="ornamentGold3D" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stop-color="#fef9c3"/>
                    <stop offset="35%" stop-color="#fbbf24"/>
                    <stop offset="85%" stop-color="#b45309"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </radialGradient>
                <radialGradient id="ornamentBlue3D" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stop-color="#bae6fd"/>
                    <stop offset="35%" stop-color="#0284c7"/>
                    <stop offset="85%" stop-color="#1e3a8a"/>
                    <stop offset="100%" stop-color="#0f172a"/>
                </radialGradient>
                <radialGradient id="starHalo3D" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
                    <stop offset="50%" stop-color="#f59e0b" stop-opacity="0.4"/>
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
                </radialGradient>

                <linearGradient id="gingerWall3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#d97706"/>
                    <stop offset="55%" stop-color="#b45309"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </linearGradient>
                <linearGradient id="gingerRoof3D" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#9f1239"/>
                    <stop offset="100%" stop-color="#4c0519"/>
                </linearGradient>
                <radialGradient id="gingerCookie3D" cx="35%" cy="28%" r="72%">
                    <stop offset="0%" stop-color="#f59e0b"/>
                    <stop offset="55%" stop-color="#b45309"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </radialGradient>

                <radialGradient id="kdFace3D" cx="38%" cy="32%" r="70%">
                    <stop offset="0%" stop-color="#fff7ed"/>
                    <stop offset="55%" stop-color="#ffedd5"/>
                    <stop offset="88%" stop-color="#fed7aa"/>
                    <stop offset="100%" stop-color="#fdba74"/>
                </radialGradient>
                <linearGradient id="kdHair3D" x1="0.2" y1="0" x2="0.85" y2="1">
                    <stop offset="0%" stop-color="#7c3f1d"/>
                    <stop offset="45%" stop-color="#4a200b"/>
                    <stop offset="100%" stop-color="#230d03"/>
                </linearGradient>
                <linearGradient id="kdCoat3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="65%" stop-color="#f1f5f9"/>
                    <stop offset="100%" stop-color="#cbd5e1"/>
                </linearGradient>
                <linearGradient id="kdInnerTeal3D" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#14b8a6"/>
                    <stop offset="50%" stop-color="#0f766e"/>
                    <stop offset="100%" stop-color="#115e59"/>
                </linearGradient>
            </defs>

            <!-- ================= 1. ต้นคริสต์มาส 3D ทรงพุ่มหรูหรา ================= -->
            <g class="corner-tree-group" id="festive3DTree">
                <ellipse cx="64" cy="196" rx="46" ry="6.5" fill="rgba(14, 116, 144, 0.25)"/>

                <rect x="55" y="168" width="18" height="27" rx="3" fill="#451a03"/>
                <rect x="57" y="168" width="6" height="27" fill="#78350f"/>

                <g transform="translate(26, 178)">
                    <rect x="0" y="0" width="20" height="17" rx="2.5" fill="#991b1b"/>
                    <rect x="8" y="0" width="4" height="17" fill="#fde047"/>
                    <rect x="0" y="7" width="20" height="3.5" fill="#fde047"/>
                </g>
                <g transform="translate(82, 181)">
                    <rect x="0" y="0" width="17" height="14" rx="2" fill="#1e3a8a"/>
                    <rect x="7" y="0" width="3.5" height="14" fill="#fbbf24"/>
                    <rect x="0" y="5.5" width="17" height="3" fill="#fbbf24"/>
                </g>

                <path d="M64 102 C44 128, 22 152, 14 170 C36 178, 92 178, 114 170 C106 152, 84 128, 64 102 Z" fill="url(#treeTier3D_2)"/>
                <path d="M14 170 Q32 176 48 171 Q64 178 80 171 Q96 176 114 170" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.9"/>

                <path d="M64 76 C46 98, 28 120, 21 138 C42 146, 86 146, 107 138 C100 120, 82 98, 64 76 Z" fill="url(#treeTier3D_1)"/>
                <path d="M21 138 Q38 144 52 139 Q64 145 76 139 Q90 144 107 138" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.92"/>

                <path d="M64 52 C50 70, 35 88, 29 104 C47 111, 81 111, 99 104 C93 88, 78 70, 64 52 Z" fill="url(#treeTier3D_2)"/>
                <path d="M29 104 Q45 109 64 106 Q83 109 99 104" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.95"/>

                <path d="M64 30 C54 44, 43 58, 38 72 C52 78, 76 78, 90 72 C85 58, 74 44, 64 30 Z" fill="url(#treeTier3D_1)"/>
                <path d="M38 72 Q52 77 64 74 Q76 77 90 72" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" fill="none"/>

                <path d="M44 64 Q64 74 84 62" stroke="#fde047" stroke-width="2.2" fill="none" opacity="0.85"/>
                <path d="M32 98 Q64 114 96 96" stroke="#fde047" stroke-width="2.5" fill="none" opacity="0.85"/>
                <path d="M22 134 Q64 154 106 132" stroke="#fde047" stroke-width="2.8" fill="none" opacity="0.85"/>
                <path d="M16 164 Q64 182 112 162" stroke="#fde047" stroke-width="3" fill="none" opacity="0.85"/>

                <circle cx="52" cy="64" r="4.2" fill="url(#ornamentRed3D)"/>
                <circle cx="75" cy="68" r="3.8" fill="url(#ornamentGold3D)"/>
                <circle cx="42" cy="96" r="4.8" fill="url(#ornamentGold3D)"/>
                <circle cx="65" cy="94" r="5" fill="url(#ornamentBlue3D)"/>
                <circle cx="85" cy="99" r="4.5" fill="url(#ornamentRed3D)"/>
                <circle cx="34" cy="130" r="5.5" fill="url(#ornamentRed3D)"/>
                <circle cx="56" cy="126" r="5.2" fill="url(#ornamentGold3D)"/>
                <circle cx="78" cy="131" r="5.5" fill="url(#ornamentBlue3D)"/>
                <circle cx="96" cy="128" r="4.8" fill="url(#ornamentGold3D)"/>
                <circle cx="28" cy="160" r="5.8" fill="url(#ornamentBlue3D)"/>
                <circle cx="50" cy="156" r="6" fill="url(#ornamentRed3D)"/>
                <circle cx="74" cy="161" r="5.8" fill="url(#ornamentGold3D)"/>
                <circle cx="98" cy="158" r="5.5" fill="url(#ornamentRed3D)"/>

                <circle class="tree-light-blink-1" cx="62" cy="52" r="2.2" fill="#fef08a"/>
                <circle class="tree-light-blink-2" cx="53" cy="84" r="2.4" fill="#38bdf8"/>
                <circle class="tree-light-blink-3" cx="76" cy="86" r="2.4" fill="#fda4af"/>
                <circle class="tree-light-blink-1" cx="45" cy="116" r="2.5" fill="#fef08a"/>
                <circle class="tree-light-blink-2" cx="68" cy="115" r="2.5" fill="#6ee7b7"/>
                <circle class="tree-light-blink-3" cx="88" cy="118" r="2.5" fill="#fef08a"/>
                <circle class="tree-light-blink-1" cx="38" cy="148" r="2.6" fill="#fda4af"/>
                <circle class="tree-light-blink-2" cx="63" cy="146" r="2.6" fill="#fef08a"/>
                <circle class="tree-light-blink-3" cx="86" cy="149" r="2.6" fill="#38bdf8"/>

                <g class="tree-star-glow">
                    <circle cx="64" cy="24" r="14" fill="url(#starHalo3D)"/>
                    <polygon points="64,11 67.5,19 76,20 69.5,25.5 71.5,34 64,29.5 56.5,34 58.5,25.5 52,20 60.5,19" fill="#fde047" stroke="#f59e0b" stroke-width="1"/>
                </g>
            </g>

            <!-- ================= 2. บ้านขนมปังขิง (GINGERBREAD HOUSE - เปิดประตูได้) ================= -->
            <g class="ginger-house-group" id="festiveGingerHouse" transform="translate(116, 108)">
                <ellipse cx="46" cy="88" rx="44" ry="5.5" fill="rgba(14, 116, 144, 0.22)"/>

                <rect x="64" y="10" width="11" height="18" rx="2" fill="#991b1b" stroke="#ffffff" stroke-width="1.2"/>
                <path d="M62 10 Q69 5 77 10" stroke="#ffffff" stroke-width="4" stroke-linecap="round" fill="none"/>

                <rect x="12" y="38" width="68" height="48" rx="4" fill="url(#gingerWall3D)" stroke="#78350f" stroke-width="1.2"/>
                <path d="M10 85 Q22 81 34 85 Q46 81 58 85 Q70 81 82 85" stroke="#ffffff" stroke-width="4" stroke-linecap="round" fill="none"/>

                <!-- โถงด้านในเมื่อประตูเปิด -->
                <path class="warm-window-glow" d="M37 86 L37 62 C37 52, 55 52, 55 62 L55 86 Z" fill="#fef08a"/>
                <!-- เจ้าเหมียวคุกกี้แอบมองออกมา -->
                <g class="ginger-kitty-peek">
                    <circle cx="46" cy="77" r="6" fill="#d97706"/>
                    <polygon points="41,73 42,68 45,72" fill="#d97706"/>
                    <polygon points="51,73 50,68 47,72" fill="#d97706"/>
                    <circle cx="44" cy="76.5" r="1" fill="#0f172a"/>
                    <circle cx="48" cy="76.5" r="1" fill="#0f172a"/>
                    <path d="M45 78.5 Q46 79.5 47 78.5" stroke="#991b1b" stroke-width="1" fill="none"/>
                </g>

                <!-- บานประตูบ้านขนมปังขิง -->
                <g class="ginger-door-leaf">
                    <path d="M37 86 L37 62 C37 52, 55 52, 55 62 L55 86 Z" fill="#fef3c7" stroke="#ffffff" stroke-width="2.2"/>
                    <circle cx="50" cy="73" r="1.8" fill="#be123c"/>
                </g>

                <rect class="warm-window-glow" x="18" y="54" width="12" height="12" rx="2" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
                <line x1="24" y1="54" x2="24" y2="66" stroke="#ffffff" stroke-width="1.3"/>
                <line x1="18" y1="60" x2="30" y2="60" stroke="#ffffff" stroke-width="1.3"/>

                <rect class="warm-window-glow" x="62" y="54" width="12" height="12" rx="2" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
                <line x1="68" y1="54" x2="68" y2="66" stroke="#ffffff" stroke-width="1.3"/>
                <line x1="62" y1="60" x2="74" y2="60" stroke="#ffffff" stroke-width="1.3"/>

                <polygon points="46,6 4,42 88,42" fill="url(#gingerRoof3D)" stroke="#4c0519" stroke-width="1.2"/>
                <path d="M4 42 Q14 48 24 42 Q34 48 46 42 Q58 48 68 42 Q78 48 88 42" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" fill="none"/>
                <path d="M46 6 L4 42 M46 6 L88 42" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>

                <circle cx="46" cy="24" r="5" fill="#10b981" stroke="#ffffff" stroke-width="1.5"/>
                <circle cx="31" cy="34" r="3" fill="#f43f5e" stroke="#ffffff" stroke-width="1"/>
                <circle cx="61" cy="34" r="3" fill="#38bdf8" stroke="#ffffff" stroke-width="1"/>
            </g>

            <!-- ================= 3. มนุษย์ขนมปังขิง 3D (GINGERBREAD MAN) ================= -->
            <g class="gingerbread-group" id="festiveGingerbread">
                <ellipse cx="244" cy="196" rx="16" ry="4" fill="rgba(14, 116, 144, 0.2)"/>
                <circle cx="244" cy="144" r="11.5" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="0.9"/>
                <circle cx="240" cy="142" r="1.5" fill="#ffffff"/>
                <circle cx="248" cy="142" r="1.5" fill="#ffffff"/>
                <path d="M240 147 Q244 151 248 147" stroke="#be123c" stroke-width="1.6" stroke-linecap="round" fill="none"/>
                <path d="M234 158 L254 158 L257 180 L231 180 Z" fill="url(#gingerCookie3D)"/>
                <path d="M233 160 L223 153" stroke="url(#gingerCookie3D)" stroke-width="6.5" stroke-linecap="round"/>
                <path d="M255 160 L265 153" stroke="url(#gingerCookie3D)" stroke-width="6.5" stroke-linecap="round"/>
                <path d="M238 179 L235 193" stroke="url(#gingerCookie3D)" stroke-width="7" stroke-linecap="round"/>
                <path d="M250 179 L253 193" stroke="url(#gingerCookie3D)" stroke-width="7" stroke-linecap="round"/>
                <path d="M225 155 Q228 152 231 156" stroke="#ffffff" stroke-width="1.6" fill="none"/>
                <path d="M257 156 Q260 152 263 155" stroke="#ffffff" stroke-width="1.6" fill="none"/>
                <path d="M233 188 Q236 186 239 189" stroke="#ffffff" stroke-width="1.6" fill="none"/>
                <path d="M249 189 Q252 186 255 188" stroke="#ffffff" stroke-width="1.6" fill="none"/>
                <path d="M244 155 L239 152 L239 158 Z M244 155 L249 152 L249 158 Z" fill="#059669"/>
                <circle cx="244" cy="165" r="2.2" fill="#e11d48"/>
                <circle cx="244" cy="173" r="2.2" fill="#10b981"/>
            </g>

            <!-- ================= 4. ครูดรีม 3D ART CHARACTER ================= -->
            <g class="krudream-character-root" id="krudreamCharacter">
                <ellipse cx="325" cy="196" rx="28" ry="6" fill="rgba(14, 116, 144, 0.28)"/>

                <rect x="313" y="160" width="9" height="27" rx="4.5" fill="#fed7aa"/>
                <rect x="329" y="160" width="9" height="27" rx="4.5" fill="#fed7aa"/>
                <path d="M310 184 C310 180, 323 180, 323 185 L323 194 L308 194 Z" fill="#0f172a"/>
                <path d="M328 184 C328 180, 341 180, 341 185 L341 194 L326 194 Z" fill="#0f172a"/>
                <rect x="308" y="192" width="15" height="3" rx="1.5" fill="#f8fafc"/>
                <rect x="326" y="192" width="15" height="3" rx="1.5" fill="#f8fafc"/>

                <path d="M303 142 L347 142 L352 164 C335 168, 315 168, 298 164 Z" fill="#1e293b"/>
                <path d="M312 142 L310 165 M325 142 L325 166 M338 142 L340 165" stroke="#0f172a" stroke-width="1.3"/>

                <path d="M305 110 L345 110 L347 144 L303 144 Z" fill="url(#kdInnerTeal3D)"/>
                <path d="M302 108 L316 108 L314 146 L299 146 Z" fill="url(#kdCoat3D)" stroke="#cbd5e1" stroke-width="0.9"/>
                <path d="M334 108 L348 108 L351 146 L336 146 Z" fill="url(#kdCoat3D)" stroke="#cbd5e1" stroke-width="0.9"/>
                <polygon points="316,108 323,122 315,127" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.6"/>
                <polygon points="334,108 327,122 335,127" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.6"/>

                <g transform="translate(337, 121)">
                    <circle cx="4" cy="4" r="3.6" stroke="#059669" stroke-width="2" fill="none"/>
                    <circle cx="4" cy="1.2" r="1.2" fill="#e11d48"/>
                </g>

                <rect x="319" y="102" width="12" height="10" rx="4" fill="#fed7aa"/>
                <path d="M317 109 Q325 114 333 109" stroke="#fbbf24" stroke-width="1.3" fill="none"/>
                <polygon points="325,112 326.5,115 329.5,115.5 327,117.5 327.8,120.5 325,118.8 322.2,120.5 323,117.5 320.5,115.5 323.5,115" fill="#f59e0b"/>

                <g class="kd-waving-arm">
                    <path d="M303 113 C291 106, 283 96, 280 86" stroke="url(#kdCoat3D)" stroke-width="11" stroke-linecap="round" fill="none"/>
                    <path d="M303 113 C291 106, 283 96, 280 86" stroke="#cbd5e1" stroke-width="11" stroke-linecap="round" fill="none" opacity="0.25"/>
                    <circle cx="280" cy="86" r="5.5" fill="#ffffff"/>
                    <circle cx="279" cy="82" r="5" fill="#fed7aa"/>
                    <ellipse cx="274" cy="82" rx="2.3" ry="1.6" fill="#fed7aa"/>
                </g>

                <g>
                    <path d="M346 113 C356 122, 358 134, 353 144" stroke="url(#kdCoat3D)" stroke-width="11" stroke-linecap="round" fill="none"/>
                    <circle cx="353" cy="144" r="5.2" fill="#ffffff"/>
                    <g transform="translate(340, 129) rotate(-14)">
                        <rect x="0" y="0" width="21" height="26" rx="2.5" fill="#881337" stroke="#fbbf24" stroke-width="1.2"/>
                        <rect x="2.5" y="2.5" width="16" height="21" rx="1.5" fill="#9f1239"/>
                        <text x="10.5" y="14" font-size="6.5" font-weight="800" fill="#fef08a" text-anchor="middle" font-family="Prompt, sans-serif">KD</text>
                        <line x1="5" y1="18.5" x2="16" y2="18.5" stroke="#fde047" stroke-width="1.2" stroke-linecap="round"/>
                    </g>
                    <circle cx="347" cy="143" r="4.6" fill="#fed7aa"/>
                </g>

                <g class="kd-head-group">
                    <g class="kd-ponytail-hair">
                        <path d="M346 54 C366 56, 374 78, 366 98 C362 106, 353 108, 349 100 C354 88, 353 72, 344 62 Z" fill="url(#kdHair3D)"/>
                        <path d="M352 62 C362 68, 364 82, 359 94" stroke="#9a5228" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
                        <circle cx="348" cy="57" r="4" fill="#be123c"/>
                        <path d="M348 57 L341 51 L343 61 Z M348 57 L355 51 L353 61 Z" fill="#e11d48"/>
                    </g>

                    <path d="M297 76 C295 52, 310 42, 325 42 C340 42, 355 52, 353 76 C353 92, 346 102, 340 103 L310 103 C304 102, 297 92, 297 76 Z" fill="url(#kdHair3D)"/>

                    <circle cx="301" cy="80" r="4.5" fill="#fed7aa"/>
                    <circle cx="349" cy="80" r="4.5" fill="#fed7aa"/>

                    <path d="M303 68 C303 52, 347 52, 347 68 C347 88, 338 103, 325 103 C312 103, 303 88, 303 68 Z" fill="url(#kdFace3D)"/>

                    <path d="M302 72 C304 52, 318 46, 325 48 C332 46, 346 52, 348 72 C343 63, 336 59, 329 64 C324 58, 318 60, 314 66 C310 60, 305 64, 302 72 Z" fill="url(#kdHair3D)"/>
                    <path d="M312 56 Q325 53 338 56" stroke="#b4693e" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.7"/>

                    <path d="M311 69 Q315 67 319 69" stroke="#3e1c0a" stroke-width="1.6" stroke-linecap="round" fill="none"/>
                    <path d="M331 69 Q335 67 339 69" stroke="#3e1c0a" stroke-width="1.6" stroke-linecap="round" fill="none"/>

                    <ellipse cx="315" cy="77" rx="4.4" ry="5" fill="#1e1b18"/>
                    <circle cx="313.5" cy="75" r="1.7" fill="#ffffff"/>
                    <circle cx="316.5" cy="79" r="0.9" fill="#ffffff"/>
                    <path d="M310 74 L308 72" stroke="#1e1b18" stroke-width="1.3" stroke-linecap="round"/>

                    <ellipse cx="335" cy="77" rx="4.4" ry="5" fill="#1e1b18"/>
                    <circle cx="333.5" cy="75" r="1.7" fill="#ffffff"/>
                    <circle cx="336.5" cy="79" r="0.9" fill="#ffffff"/>
                    <path d="M340 74 L342 72" stroke="#1e1b18" stroke-width="1.3" stroke-linecap="round"/>

                    <circle cx="315" cy="77" r="6.4" stroke="#b45309" stroke-width="1.3" fill="rgba(255,255,255,0.12)"/>
                    <circle cx="335" cy="77" r="6.4" stroke="#b45309" stroke-width="1.3" fill="rgba(255,255,255,0.12)"/>
                    <path d="M321.4 76.5 Q325 75.2 328.6 76.5" stroke="#b45309" stroke-width="1.3" fill="none"/>

                    <ellipse cx="309" cy="84" rx="4.2" ry="2.5" fill="#fb7185" opacity="0.5"/>
                    <ellipse cx="341" cy="84" rx="4.2" ry="2.5" fill="#fb7185" opacity="0.5"/>

                    <path d="M324 82 Q325 84 326 82" stroke="#d97706" stroke-width="1.2" stroke-linecap="round" fill="none"/>

                    <path d="M319 89 Q325 95.5 331 89" stroke="#be123c" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                    <path d="M321 90 Q325 94 329 90 Z" fill="#fda4af"/>

                    <g transform="rotate(-10 325 50)">
                        <path d="M308 50 C310 35, 326 31, 339 48 C326 44, 305 34, 298 36 C302 41, 305 46, 308 50 Z" fill="#9f1239" stroke="#fbbf24" stroke-width="0.9"/>
                        <rect x="306" y="47" width="35" height="6" rx="3" fill="#ffffff"/>
                        <g class="kd-santa-pom">
                            <circle cx="297" cy="36" r="4.2" fill="#ffffff"/>
                        </g>
                    </g>
                </g>
            </g>
        </svg>
    `;

    // =========================================================================
    // คลังคำทำนาย & คำอวยพรเล็ก ๆ เมื่อรับกล่องของขวัญซานต้าได้ (FEATURE 2)
    // =========================================================================
    const GIFT_FORTUNES = [
        {
            title: 'การ์ดดวงดาวแห่งความแม่นยำ 🌟',
            message: 'ช่วงนี้ดวงการอ่านหนังสือกำลังพุ่ง! เรื่องที่ทบทวนก่อนสอบจะออกตรงจุดแบบไม่คาดคิด'
        },
        {
            title: 'การ์ดสมองปลอดโปร่ง 🧠✨',
            message: 'ขอให้ทุกโจทย์ที่เจอตีความแตกฉาน คิดเลขไว วิเคราะห์บทความเฉียบคมทุกข้อ!'
        },
        {
            title: 'การ์ดโชคลาภแห่งความพยายาม 🍀',
            message: 'ความสม่ำเสมอของคุณกำลังผลิดอกออกผล ขอให้คะแนนสอบรอบนี้พุ่งทะลุเป้าที่ตั้งใจไว้!'
        },
        {
            title: 'การ์ดพลังใจจาก KRUDREAM LAND 💖',
            message: 'เหนื่อยก็พัก เติมพลังแล้วลุยต่อ ครูดรีมและแก๊งขั้วโลกเอาใจช่วยอยู่ตรงนี้เสมอนะ!'
        },
        {
            title: 'การ์ดความสำเร็จที่รออยู่ 🎓🎄',
            message: 'ขอให้เส้นทางสู่โรงเรียนในฝันราบรื่น สมหวังดั่งใจปรารถนาทุกประการ!'
        }
    ];

    const WISH_STAR_BLESSINGS = [
        '🌠 ดาวตกแห่งพร: ขอให้ข้อที่อ่านออกสอบตรงเป๊ะทุกข้อ!',
        '🌠 ดาวตกแห่งพร: ขอให้สมองปลอดโปร่ง ทำข้อสอบทันเวลาสบายๆ!',
        '🌠 ดาวตกแห่งพร: ขอให้สอบติดโรงเรียนในฝันที่ตั้งใจไว้นะ!',
        '🌠 ดาวตกแห่งพร: ความพยายามไม่เคยทำร้ายใคร สู้ๆ นะคนเก่ง!'
    ];

    // =========================================================================
    // ระบบสุ่มท่าทางโต้ตอบไม่ซ้ำ (Multi-Action Interactive Animation Engine)
    // =========================================================================
    const ACTION_POOL = {
        krudream: [
            {
                text: 'Merry Christmas! ขอให้ได้คะแนนเต็มทุกวิชาเลยนะ!',
                keyframes: [
                    { transform: 'translateY(0) scale(1, 1) rotate(0deg)' },
                    { transform: 'translateY(3px) scale(1.07, 0.92) rotate(0deg)', offset: 0.14 },
                    { transform: 'translateY(-32px) scale(0.95, 1.07) rotate(-4deg)', offset: 0.45 },
                    { transform: 'translateY(-28px) scale(0.96, 1.05) rotate(4deg)', offset: 0.62 },
                    { transform: 'translateY(2px) scale(1.05, 0.94) rotate(0deg)', offset: 0.85 },
                    { transform: 'translateY(0) scale(1, 1) rotate(0deg)' }
                ],
                duration: 850
            },
            {
                text: 'สวัสดีจ้า! ครูดรีมเป็นกำลังใจให้ตั้งใจสอบนะ!',
                keyframes: [
                    { transform: 'rotate(0deg) scale(1)' },
                    { transform: 'rotate(-10deg) translateX(-6px) scale(1.03)', offset: 0.25 },
                    { transform: 'rotate(10deg) translateX(6px) scale(1.03)', offset: 0.55 },
                    { transform: 'rotate(-5deg) translateX(-3px)', offset: 0.8 },
                    { transform: 'rotate(0deg) scale(1)' }
                ],
                duration: 820
            },
            {
                text: 'หมุนตัวรับพรปีใหม่ เฮงๆ ปังๆ ตลอดปี!',
                keyframes: [
                    { transform: 'translateY(0) scaleX(1)' },
                    { transform: 'translateY(-18px) scaleX(0.15)', offset: 0.3 },
                    { transform: 'translateY(-24px) scaleX(-1)', offset: 0.5 },
                    { transform: 'translateY(-14px) scaleX(-0.15)', offset: 0.75 },
                    { transform: 'translateY(0) scaleX(1)' }
                ],
                duration: 860
            }
        ],
        polarBear: [
            {
                text: 'โฮ่ง! หมีขั้วโลกส่งความเย็นสดชื่นให้จ้า!',
                keyframes: [
                    { transform: 'translateY(0) scale(1, 1)' },
                    { transform: 'translateY(3px) scale(1.08, 0.91)', offset: 0.16 },
                    { transform: 'translateY(-28px) scale(0.94, 1.07)', offset: 0.48 },
                    { transform: 'translateY(2px) scale(1.06, 0.94)', offset: 0.82 },
                    { transform: 'translateY(0) scale(1, 1)' }
                ],
                duration: 800
            },
            {
                text: 'ดุ๊กดิ๊กๆ~ อากาศหนาวแต่อบอุ่นใจเสมอ!',
                keyframes: [
                    { transform: 'rotate(0deg)' },
                    { transform: 'rotate(-12deg) translateX(-5px)', offset: 0.22 },
                    { transform: 'rotate(12deg) translateX(5px)', offset: 0.48 },
                    { transform: 'rotate(-8deg) translateX(-3px)', offset: 0.74 },
                    { transform: 'rotate(0deg)' }
                ],
                duration: 780
            }
        ],
        snowman: [
            {
                text: 'สวัสดีครับ! ผมชื่อสโนว์แมน ยินดีที่ได้รู้จัก!',
                keyframes: [
                    { transform: 'rotate(0deg) scale(1)' },
                    { transform: 'rotate(-14deg) scale(1.04)', offset: 0.25 },
                    { transform: 'rotate(14deg) scale(1.04)', offset: 0.55 },
                    { transform: 'rotate(-6deg)', offset: 0.8 },
                    { transform: 'rotate(0deg) scale(1)' }
                ],
                duration: 800
            },
            {
                text: 'ฮึบ! กระโดดตัวลอยเลยครับ!',
                keyframes: [
                    { transform: 'translateY(0) scale(1, 1)' },
                    { transform: 'translateY(3px) scale(1.1, 0.9)', offset: 0.18 },
                    { transform: 'translateY(-26px) scale(0.93, 1.08)', offset: 0.5 },
                    { transform: 'translateY(0) scale(1, 1)' }
                ],
                duration: 760
            }
        ],
        gingerbread: [
            {
                text: 'แฮปปี้ฮอลิเดย์! มนุษย์ขนมปังขิงมาเต้นให้ดู!',
                keyframes: [
                    { transform: 'translateY(0) rotate(0deg)' },
                    { transform: 'translateY(-24px) rotate(-14deg)', offset: 0.3 },
                    { transform: 'translateY(-20px) rotate(14deg)', offset: 0.62 },
                    { transform: 'translateY(0) rotate(0deg)' }
                ],
                duration: 760
            },
            {
                text: 'เด้งดึ๋งๆ เติมพลังความสดใสในการเรียน!',
                keyframes: [
                    { transform: 'translateY(0) scale(1)' },
                    { transform: 'translateY(-18px) scale(1.08)', offset: 0.25 },
                    { transform: 'translateY(0) scale(1.08, 0.92)', offset: 0.5 },
                    { transform: 'translateY(-16px) scale(1.08)', offset: 0.75 },
                    { transform: 'translateY(0) scale(1)' }
                ],
                duration: 760
            }
        ],
        tree: [
            {
                text: 'เขย่าต้นคริสต์มาส! โปรยดวงดาวแห่งความโชคดี!',
                keyframes: [
                    { transform: 'rotate(0deg) scale(1)' },
                    { transform: 'rotate(-5deg) scale(1.03)', offset: 0.2 },
                    { transform: 'rotate(5deg) scale(1.03)', offset: 0.45 },
                    { transform: 'rotate(-3deg) scale(1.02)', offset: 0.7 },
                    { transform: 'rotate(0deg) scale(1)' }
                ],
                duration: 720
            }
        ],
        igloo: [
            {
                text: 'อบอุ่นจังเลย! กระท่อมน้ำแข็งพร้อมต้อนรับเสมอ!',
                keyframes: [
                    { transform: 'scale(1, 1)' },
                    { transform: 'scale(1.06, 0.94)', offset: 0.25 },
                    { transform: 'scale(0.97, 1.04)', offset: 0.58 },
                    { transform: 'scale(1, 1)' }
                ],
                duration: 680
            }
        ],
        santa: [
            {
                text: 'โฮ่ โฮ่ โฮ่! รีบคลิกที่กล่องของขวัญกลางอากาศเพื่อเปิดคำทำนายเลย!',
                keyframes: [
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.08) rotate(-3deg)', offset: 0.3 },
                    { transform: 'scale(1.05) rotate(3deg)', offset: 0.65 },
                    { transform: 'scale(1)' }
                ],
                duration: 680
            }
        ]
    };

    const lastActionIndexMap = {};

    function pickNextAction(characterKey) {
        const pool = ACTION_POOL[characterKey] || [];
        if (pool.length === 0) return null;
        if (pool.length === 1) return pool[0];

        const lastIdx = lastActionIndexMap[characterKey] ?? -1;
        let nextIdx = Math.floor(Math.random() * pool.length);
        if (nextIdx === lastIdx) {
            nextIdx = (nextIdx + 1) % pool.length;
        }
        lastActionIndexMap[characterKey] = nextIdx;
        return pool[nextIdx];
    }

    function playMultiActionAnimation(el, characterKey, bubbleSide = 'right', customText = null) {
        if (!el) return;
        const action = pickNextAction(characterKey);
        if (!action) return;

        el.getAnimations().forEach(anim => anim.cancel());
        el.classList.add('is-interacting');

        const animation = el.animate(action.keyframes, {
            duration: action.duration || 800,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            fill: 'none'
        });

        animation.onfinish = () => {
            el.classList.remove('is-interacting');
        };
        animation.oncancel = () => {
            el.classList.remove('is-interacting');
        };

        showCharacterBubble(customText || action.text, bubbleSide);
    }

    // 2. Canvas Physics Engine (หิมะตก + พายุหิมะ + แสงเหนือ + ดาวตก + ปาบอลหิมะ + ละอองดาวเมาส์)
    class FestivePhysicsEngine {
        constructor(fgCanvas, bgCanvas) {
            this.canvas = fgCanvas;
            this.ctx = fgCanvas.getContext('2d');
            this.bgCanvas = bgCanvas || null;
            this.bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.dpr = Math.min(window.devicePixelRatio || 1, 2);

            this.stars = [];
            this.snowflakes = [];
            this.sparkles = [];
            this.shootingStars = [];
            this.snowballs = []; // [FEATURE 1] บอลหิมะที่ปาออกไป
            this.wind = 0.22;
            this.targetWind = 0.22;
            this.blizzardUntil = 0; // [FEATURE 5] เวลาสิ้นสุดพายุหิมะ
            this.time = 0;
            this.scrollY = window.scrollY || 0;
            this.smoothScrollY = this.scrollY;
            this.snowEnabled = localStorage.getItem('krudream_snow_enabled') !== 'false';
            this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            this.snowSprite = this.createSnowflakeSprite();

            this.resize();
            this.initStars();
            this.initSnowflakes();
        }

        setSnowEnabled(enabled) {
            this.snowEnabled = !!enabled;
            localStorage.setItem('krudream_snow_enabled', this.snowEnabled ? 'true' : 'false');
            this.canvas.style.opacity = this.snowEnabled ? '1' : '0';
            if (this.bgCanvas) {
                this.bgCanvas.style.opacity = this.snowEnabled ? '1' : '0.45';
            }
        }

        initStars() {
            const count = this.width < 640 ? 42 : 85;
            this.stars = [];
            for (let i = 0; i < count; i++) {
                this.stars.push({
                    x: Math.random() * this.width,
                    y: Math.random() * (this.height * 0.62),
                    r: 0.6 + Math.random() * 1.65,
                    phase: Math.random() * Math.PI * 2,
                    speed: 0.015 + Math.random() * 0.032,
                    tint: Math.random() > 0.72 ? '#fef08a' : (Math.random() > 0.45 ? '#e0f2fe' : '#ffffff')
                });
            }
        }

        createSnowflakeSprite() {
            const spriteSize = 32;
            const half = spriteSize / 2;
            const offCanvas = document.createElement('canvas');
            offCanvas.width = spriteSize;
            offCanvas.height = spriteSize;
            const offCtx = offCanvas.getContext('2d');

            const grad = offCtx.createRadialGradient(half, half, 0, half, half, half);
            grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
            grad.addColorStop(0.65, 'rgba(224, 242, 254, 0.7)');
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            offCtx.fillStyle = grad;
            offCtx.beginPath();
            offCtx.arc(half, half, half, 0, Math.PI * 2);
            offCtx.fill();

            return offCanvas;
        }

        resize() {
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.canvas.width = this.width * this.dpr;
            this.canvas.height = this.height * this.dpr;
            this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
            if (this.bgCanvas && this.bgCtx) {
                this.bgCanvas.width = this.width * this.dpr;
                this.bgCanvas.height = this.height * this.dpr;
                this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
            }
            this.initStars();
        }

        initSnowflakes() {
            const count = this.width < 640 ? 64 : 118;
            this.snowflakes = [];
            for (let i = 0; i < count; i++) {
                this.snowflakes.push(this.createSnowflake(true));
            }
        }

        createSnowflake(randomY = false) {
            const depth = Math.random(); // 0..0.54 = background, 0.54..1.0 = foreground
            const isForeground = depth > 0.54;
            const isCrystal = depth > 0.84;
            return {
                x: Math.random() * this.width,
                y: randomY ? Math.random() * this.height : -18,
                depth,
                isForeground,
                radius: isCrystal
                    ? (3.6 + Math.random() * 3.2)
                    : (isForeground ? (2.2 + (depth - 0.54) * 5.2) : (1.1 + depth * 2.8)),
                speedY: isForeground ? (0.85 + depth * 1.15) : (0.35 + depth * 0.75),
                swayAmp: 0.3 + Math.random() * (isForeground ? 1.15 : 0.65),
                swayFreq: 0.008 + Math.random() * 0.018,
                phase: Math.random() * Math.PI * 2,
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.025,
                opacity: isForeground ? (0.48 + (depth - 0.5) * 0.85) : (0.24 + depth * 0.45),
                isCrystal
            };
        }

        // [FEATURE 5] เริ่มพายุหิมะชั่วคราว 5 วินาที
        triggerBlizzard(durationMs = 5000) {
            this.blizzardUntil = performance.now() + durationMs;
            this.targetWind = (Math.random() > 0.5 ? 1 : -1) * 5.2;
        }

        // [FEATURE 1] ปาบอลหิมะจากขอบล่างไปยังพิกัด (targetX, targetY)
        throwSnowball(targetX, targetY) {
            const startX = this.width * 0.5 + (Math.random() - 0.5) * 160;
            const startY = this.height + 10;
            const duration = 36;
            this.snowballs.push({
                x: startX,
                y: startY,
                startX,
                startY,
                targetX,
                targetY,
                frame: 0,
                duration,
                arcHeight: 75 + Math.random() * 45
            });
        }

        // [FEATURE 4] ละอองดาวสีทองตามปลายเมาส์
        spawnCursorTrail(x, y) {
            if (this.sparkles.length > 180) {
                this.sparkles.splice(0, this.sparkles.length - 160);
            }
            this.sparkles.push({
                x: x + (Math.random() - 0.5) * 8,
                y: y + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 0.7,
                vy: 0.3 + Math.random() * 0.7,
                life: 0.85,
                decay: 0.032 + Math.random() * 0.02,
                size: 1.6 + Math.random() * 2,
                color: Math.random() > 0.35 ? '#fde047' : '#bae6fd'
            });
        }

        spawnSparkleBurst(x, y, color = '#fde047', count = 16) {
            if (this.sparkles.length > 180) {
                this.sparkles.splice(0, this.sparkles.length - 140);
            }
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
                const speed = 1.6 + Math.random() * 3.2;
                this.sparkles.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 1.2,
                    life: 1.0,
                    decay: 0.024 + Math.random() * 0.018,
                    size: 2 + Math.random() * 3,
                    color
                });
            }
        }

        spawnShootingStar() {
            const startX = this.width * (0.65 + Math.random() * 0.3);
            const startY = 40 + Math.random() * 80;
            this.shootingStars.push({
                x: startX,
                y: startY,
                vx: -(9 + Math.random() * 4),
                vy: 3.5 + Math.random() * 2,
                length: 120,
                life: 1.0
            });
        }

        drawCrystal(ctx, r) {
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI / 3) * i;
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
                const bx = Math.cos(angle) * (r * 0.55);
                const by = Math.sin(angle) * (r * 0.55);
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(angle + 0.6) * (r * 0.35), by + Math.sin(angle + 0.6) * (r * 0.35));
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(angle - 0.6) * (r * 0.35), by + Math.sin(angle - 0.6) * (r * 0.35));
            }
            ctx.stroke();
        }

        drawStarfield(ctx) {
            const isDark = document.documentElement.classList.contains('dark');
            const alphaBase = isDark ? 0.92 : 0.28;
            ctx.save();
            for (let i = 0; i < this.stars.length; i++) {
                const s = this.stars[i];
                const twinkle = 0.45 + 0.55 * Math.sin(this.time * s.speed + s.phase);
                ctx.globalAlpha = alphaBase * twinkle;
                ctx.fillStyle = s.tint;
                ctx.beginPath();
                ctx.arc(s.x, s.y - this.smoothScrollY * 0.04, s.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        drawAuroraBorealis(ctx) {
            const isDark = document.documentElement.classList.contains('dark');
            const w = this.width;
            const t = this.time * 0.011;
            const parallaxShift = this.smoothScrollY * 0.06;

            const ribbons = isDark
                ? [
                    { y: 120, amp: 28, freq: 0.0036, speed: 1.0, h: 175, c1: 'rgba(16, 185, 129, 0.02)', c2: 'rgba(52, 211, 153, 0.16)', c3: 'rgba(56, 189, 248, 0.06)' },
                    { y: 165, amp: 22, freq: 0.0048, speed: -0.85, h: 155, c1: 'rgba(56, 189, 248, 0.02)', c2: 'rgba(56, 189, 248, 0.14)', c3: 'rgba(168, 85, 247, 0.10)' },
                    { y: 95, amp: 18, freq: 0.0029, speed: 0.65, h: 135, c1: 'rgba(167, 243, 208, 0.0)', c2: 'rgba(253, 224, 71, 0.05)', c3: 'rgba(16, 185, 129, 0.09)' }
                ]
                : [
                    { y: 125, amp: 22, freq: 0.0034, speed: 0.8, h: 145, c1: 'rgba(14, 165, 233, 0.0)', c2: 'rgba(56, 189, 248, 0.11)', c3: 'rgba(16, 185, 129, 0.07)' },
                    { y: 158, amp: 18, freq: 0.0045, speed: -0.65, h: 130, c1: 'rgba(244, 63, 94, 0.0)', c2: 'rgba(251, 191, 36, 0.06)', c3: 'rgba(125, 211, 252, 0.08)' }
                ];

            ctx.save();
            for (const rb of ribbons) {
                const grad = ctx.createLinearGradient(0, rb.y - rb.h * 0.5, 0, rb.y + rb.h * 0.6);
                grad.addColorStop(0, 'rgba(0,0,0,0)');
                grad.addColorStop(0.38, rb.c2);
                grad.addColorStop(0.72, rb.c3);
                grad.addColorStop(1, rb.c1);

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                for (let x = 0; x <= w + 40; x += 36) {
                    const wave = Math.sin(x * rb.freq + t * rb.speed) * rb.amp
                        + Math.cos(x * rb.freq * 1.9 - t * rb.speed * 0.7) * (rb.amp * 0.45);
                    ctx.lineTo(x, rb.y + wave - parallaxShift);
                }
                ctx.lineTo(w, 0);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }

        drawParallaxMountains(ctx) {
            const w = this.width;
            const h = this.height;
            const isDark = document.documentElement.classList.contains('dark');
            const pFar = Math.min(28, this.smoothScrollY * 0.035);
            const pMid = Math.min(40, this.smoothScrollY * 0.06);

            ctx.save();
            const farGrad = ctx.createLinearGradient(0, h - 185, 0, h);
            farGrad.addColorStop(0, isDark ? 'rgba(30, 58, 138, 0.36)' : 'rgba(186, 230, 253, 0.45)');
            farGrad.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(224, 242, 254, 0.72)');
            ctx.fillStyle = farGrad;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(0, h - 110 + pFar);
            ctx.quadraticCurveTo(w * 0.12, h - 185 + pFar, w * 0.24, h - 122 + pFar);
            ctx.quadraticCurveTo(w * 0.38, h - 62 + pFar, w * 0.52, h - 148 + pFar);
            ctx.quadraticCurveTo(w * 0.66, h - 205 + pFar, w * 0.80, h - 118 + pFar);
            ctx.quadraticCurveTo(w * 0.91, h - 75 + pFar, w, h - 132 + pFar);
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();

            const midGrad = ctx.createLinearGradient(0, h - 110, 0, h);
            midGrad.addColorStop(0, isDark ? 'rgba(6, 78, 59, 0.28)' : 'rgba(167, 243, 208, 0.26)');
            midGrad.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(241, 245, 249, 0.88)');
            ctx.fillStyle = midGrad;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(0, h - 62 + pMid);
            ctx.quadraticCurveTo(w * 0.18, h - 98 + pMid, w * 0.36, h - 48 + pMid);
            ctx.quadraticCurveTo(w * 0.58, h - 16 + pMid, w * 0.78, h - 76 + pMid);
            ctx.quadraticCurveTo(w * 0.92, h - 102 + pMid, w, h - 56 + pMid);
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();

            const pineColor = isDark ? 'rgba(6, 78, 59, 0.42)' : 'rgba(15, 118, 110, 0.16)';
            ctx.fillStyle = pineColor;
            const trees = [
                { x: w * 0.06, y: h - 54 + pMid, s: 1.0 },
                { x: w * 0.11, y: h - 68 + pMid, s: 0.78 },
                { x: w * 0.16, y: h - 60 + pMid, s: 0.9 },
                { x: w * 0.84, y: h - 62 + pMid, s: 0.85 },
                { x: w * 0.89, y: h - 74 + pMid, s: 1.08 },
                { x: w * 0.94, y: h - 58 + pMid, s: 0.75 }
            ];
            for (const tr of trees) {
                const sz = 22 * tr.s;
                ctx.beginPath();
                ctx.moveTo(tr.x, tr.y - sz * 1.9);
                ctx.lineTo(tr.x - sz * 0.65, tr.y - sz * 0.4);
                ctx.lineTo(tr.x + sz * 0.65, tr.y - sz * 0.4);
                ctx.closePath();
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(tr.x, tr.y - sz * 1.25);
                ctx.lineTo(tr.x - sz * 0.82, tr.y + sz * 0.35);
                ctx.lineTo(tr.x + sz * 0.82, tr.y + sz * 0.35);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }

        drawBottomSnowDrifts(ctx) {
            const h = this.height;
            const w = this.width;
            const isDark = document.documentElement.classList.contains('dark');

            ctx.save();
            const backGrad = ctx.createLinearGradient(0, h - 26, 0, h);
            backGrad.addColorStop(0, isDark ? 'rgba(186, 230, 253, 0.20)' : 'rgba(224, 242, 254, 0.76)');
            backGrad.addColorStop(1, isDark ? 'rgba(125, 211, 252, 0.34)' : 'rgba(186, 230, 253, 0.92)');
            ctx.fillStyle = backGrad;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(0, h - 14);
            ctx.quadraticCurveTo(w * 0.14, h - 28, w * 0.30, h - 11);
            ctx.quadraticCurveTo(w * 0.52, h - 3, w * 0.70, h - 15);
            ctx.quadraticCurveTo(w * 0.86, h - 29, w, h - 12);
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();

            const frontGrad = ctx.createLinearGradient(0, h - 15, 0, h);
            frontGrad.addColorStop(0, isDark ? 'rgba(241, 245, 249, 0.62)' : 'rgba(255, 255, 255, 0.98)');
            frontGrad.addColorStop(1, isDark ? 'rgba(203, 213, 225, 0.82)' : 'rgba(240, 249, 255, 1)');
            ctx.fillStyle = frontGrad;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(0, h - 9);
            ctx.quadraticCurveTo(w * 0.12, h - 18, w * 0.26, h - 7);
            ctx.quadraticCurveTo(w * 0.50, h - 1, w * 0.74, h - 9);
            ctx.quadraticCurveTo(w * 0.89, h - 19, w, h - 8);
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        updateAndDraw() {
            const ctx = this.ctx;
            const bgCtx = this.bgCtx;
            ctx.clearRect(0, 0, this.width, this.height);
            if (bgCtx) {
                bgCtx.clearRect(0, 0, this.width, this.height);
            }

            this.time += 1;
            this.smoothScrollY += (this.scrollY - this.smoothScrollY) * 0.08;

            const isBlizzard = performance.now() < this.blizzardUntil;
            if (!isBlizzard && this.time % 240 === 0) {
                this.targetWind = (Math.random() - 0.35) * 0.85;
            }
            this.wind += (this.targetWind - this.wind) * (isBlizzard ? 0.08 : 0.01);

            if (bgCtx) {
                this.drawStarfield(bgCtx);
                this.drawAuroraBorealis(bgCtx);
                this.drawParallaxMountains(bgCtx);
            }

            this.drawBottomSnowDrifts(ctx);

            const speedMultiplier = (isBlizzard ? 2.6 : 1.0) * (this.reducedMotion ? 0.35 : 1.0);
            for (let i = 0; i < this.snowflakes.length; i++) {
                const f = this.snowflakes[i];
                f.phase += f.swayFreq * speedMultiplier;
                f.rotation += f.rotSpeed * speedMultiplier;
                f.x += (Math.sin(f.phase) * f.swayAmp + this.wind) * (f.isForeground ? 1.0 : 0.65);
                f.y += f.speedY * speedMultiplier;

                if (f.y > this.height - 6) {
                    Object.assign(f, this.createSnowflake(false));
                }
                if (f.x > this.width + 15) f.x = -15;
                if (f.x < -15) f.x = this.width + 15;

                if (!this.snowEnabled) continue;

                const targetCtx = (!f.isForeground && bgCtx) ? bgCtx : ctx;
                targetCtx.save();
                targetCtx.globalAlpha = f.opacity;

                if (f.isCrystal) {
                    targetCtx.translate(f.x, f.y);
                    targetCtx.rotate(f.rotation);
                    targetCtx.strokeStyle = '#ffffff';
                    targetCtx.lineWidth = 1.15;
                    this.drawCrystal(targetCtx, f.radius);
                } else {
                    const size = f.radius * 2;
                    targetCtx.drawImage(this.snowSprite, f.x - f.radius, f.y - f.radius, size, size);
                }
                targetCtx.restore();
            }

            // [FEATURE 1] วาดลูกบอลหิมะที่พุ่งออกไป
            for (let i = this.snowballs.length - 1; i >= 0; i--) {
                const sb = this.snowballs[i];
                sb.frame += 1;
                const t = sb.frame / sb.duration;

                if (t >= 1) {
                    this.spawnSparkleBurst(sb.targetX, sb.targetY, '#ffffff', 18);
                    this.spawnSparkleBurst(sb.targetX, sb.targetY, '#bae6fd', 10);
                    checkSnowballHitCharacter(sb.targetX, sb.targetY);
                    this.snowballs.splice(i, 1);
                    continue;
                }

                const curX = sb.startX + (sb.targetX - sb.startX) * t;
                const linearY = sb.startY + (sb.targetY - sb.startY) * t;
                const arcOffset = Math.sin(t * Math.PI) * sb.arcHeight;
                const curY = linearY - arcOffset;
                const radius = 14 * (1 - t * 0.55);

                ctx.save();
                const ballGrad = ctx.createRadialGradient(curX - radius * 0.3, curY - radius * 0.3, 1, curX, curY, radius);
                ballGrad.addColorStop(0, '#ffffff');
                ballGrad.addColorStop(0.7, '#e0f2fe');
                ballGrad.addColorStop(1, '#7dd3fc');
                ctx.fillStyle = ballGrad;
                ctx.beginPath();
                ctx.arc(curX, curY, radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // วาดดาวตก
            for (let i = this.shootingStars.length - 1; i >= 0; i--) {
                const st = this.shootingStars[i];
                st.x += st.vx;
                st.y += st.vy;
                st.life -= 0.018;

                if (Math.random() < 0.6) {
                    this.sparkles.push({
                        x: st.x,
                        y: st.y,
                        vx: (Math.random() - 0.5) * 1.2,
                        vy: (Math.random() - 0.5) * 1.2,
                        life: 0.85,
                        decay: 0.03,
                        size: 2.2,
                        color: '#fef08a'
                    });
                }

                if (st.life <= 0 || st.x < -150) {
                    this.shootingStars.splice(i, 1);
                    continue;
                }

                const starCtx = bgCtx || ctx;
                starCtx.save();
                starCtx.globalAlpha = Math.max(0, st.life);
                const tailX = st.x - st.vx * 12;
                const tailY = st.y - st.vy * 12;
                const grad = starCtx.createLinearGradient(st.x, st.y, tailX, tailY);
                grad.addColorStop(0, '#ffffff');
                grad.addColorStop(0.32, '#fde047');
                grad.addColorStop(1, 'rgba(251, 191, 36, 0)');

                starCtx.strokeStyle = grad;
                starCtx.lineWidth = 3.2;
                starCtx.lineCap = 'round';
                starCtx.beginPath();
                starCtx.moveTo(st.x, st.y);
                starCtx.lineTo(tailX, tailY);
                starCtx.stroke();

                starCtx.fillStyle = '#ffffff';
                starCtx.beginPath();
                starCtx.arc(st.x, st.y, 3.2, 0, Math.PI * 2);
                starCtx.fill();
                starCtx.restore();
            }

            // วาดประกายไฟ (Sparkles)
            for (let i = this.sparkles.length - 1; i >= 0; i--) {
                const s = this.sparkles[i];
                s.x += s.vx;
                s.y += s.vy;
                s.vy += 0.03;
                s.life -= s.decay;

                if (s.life <= 0) {
                    this.sparkles.splice(i, 1);
                    continue;
                }

                ctx.save();
                ctx.globalAlpha = Math.max(0, s.life);
                ctx.fillStyle = s.color;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    }

    // [FEATURE 1] ตรวจสอบว่าบอลหิมะปาโดนตัวละครไหนหรือไม่
    function checkSnowballHitCharacter(x, y) {
        const targets = [
            { id: 'krudreamCharacter', key: 'krudream', side: 'right', msg: 'อุ๊ย! เย็นจี๊ดเลย! ปาแม่นมากคนเก่ง!' },
            { id: 'festivePolarBear', key: 'polarBear', side: 'left', msg: 'โฮ่ง! หมีขั้วโลกชอบหิมะที่สุดเลย!' },
            { id: 'festiveSnowman', key: 'snowman', side: 'left', msg: 'เย้! ตัวผมใหญ่ขึ้นอีกนิดแล้วครับ!' },
            { id: 'festiveGingerbread', key: 'gingerbread', side: 'right', msg: 'ว้าย! คุกกี้เปียกหิมะหมดแล้ว!' }
        ];

        for (const t of targets) {
            const el = document.getElementById(t.id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (x >= rect.left - 12 && x <= rect.right + 12 && y >= rect.top - 12 && y <= rect.bottom + 12) {
                soundEngine.playCharacterNote('snowballHit');
                playMultiActionAnimation(el, t.key, t.side, t.msg);
                return;
            }
        }
    }

    // [FEATURE 2] กล่องของขวัญ DOM ที่คลิกเก็บกลางอากาศได้ + แจกคำทำนาย/คำอวยพร
    function spawnCatchableGifts(startX, startY, stageEl) {
        const boxColors = [
            { bg: '#9f1239', ribbon: '#fde047' },
            { bg: '#065f46', ribbon: '#fbbf24' },
            { bg: '#1e3a8a', ribbon: '#fef08a' },
            { bg: '#b45309', ribbon: '#ffffff' }
        ];

        for (let i = 0; i < 4; i++) {
            const palette = boxColors[i % boxColors.length];
            const giftBtn = document.createElement('button');
            giftBtn.type = 'button';
            giftBtn.title = 'คลิกเพื่อเปิดคำทำนายจากซานต้า!';
            giftBtn.style.cssText = `
                position: fixed;
                left: 0;
                top: 0;
                width: 34px;
                height: 34px;
                pointer-events: auto;
                cursor: pointer;
                z-index: 10002;
                border: none;
                background: transparent;
                padding: 0;
                will-change: transform;
            `;
            giftBtn.innerHTML = `
                <svg viewBox="0 0 36 36" width="100%" height="100%">
                    <rect x="4" y="10" width="28" height="22" rx="4" fill="${palette.bg}" stroke="${palette.ribbon}" stroke-width="1.5"/>
                    <rect x="2" y="7" width="32" height="6" rx="2" fill="${palette.bg}" stroke="${palette.ribbon}" stroke-width="1.5"/>
                    <rect x="16" y="7" width="4" height="25" fill="${palette.ribbon}"/>
                    <path d="M18 7 C13 1, 8 4, 14 7 M18 7 C23 1, 28 4, 22 7" stroke="${palette.ribbon}" stroke-width="2" fill="none"/>
                </svg>
            `;
            stageEl.appendChild(giftBtn);

            let gx = startX + (Math.random() - 0.5) * 90;
            let gy = startY + 15;
            let vx = (Math.random() - 0.5) * 1.8;
            let vy = 1.1 + Math.random() * 0.9;
            let rot = (Math.random() - 0.5) * 20;
            let rotSpeed = (Math.random() - 0.5) * 2.5;
            let alive = true;

            giftBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!alive) return;
                alive = false;
                giftBtn.remove();

                soundEngine.playCharacterNote('giftCatch');
                if (activePhysicsEngine) {
                    activePhysicsEngine.spawnSparkleBurst(e.clientX, e.clientY, '#fde047', 22);
                }
                showGiftFortuneCard();
            });

            function fallStep() {
                if (!alive || !giftBtn.isConnected) return;
                gx += vx;
                gy += vy;
                vy += 0.025;
                rot += rotSpeed;

                if (gy > window.innerHeight - 25) {
                    alive = false;
                    if (activePhysicsEngine) {
                        activePhysicsEngine.spawnSparkleBurst(gx + 17, window.innerHeight - 16, '#fde047', 10);
                    }
                    giftBtn.remove();
                    return;
                }

                giftBtn.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
                requestAnimationFrame(fallStep);
            }
            requestAnimationFrame(fallStep);
        }
    }

    let fortuneAutoCloseTimer = null;
    function showGiftFortuneCard() {
        const modal = document.getElementById('festive-fortune-modal');
        if (!modal) return;
        const fortune = GIFT_FORTUNES[Math.floor(Math.random() * GIFT_FORTUNES.length)];
        modal.querySelector('.fortune-title').textContent = fortune.title;
        modal.querySelector('.fortune-msg').textContent = fortune.message;
        modal.classList.add('show');

        clearTimeout(fortuneAutoCloseTimer);
        fortuneAutoCloseTimer = setTimeout(() => {
            modal.classList.remove('show');
        }, 5500);
    }

    // 3. ตัวควบคุมการบินของขบวนกวางเรนเดียร์ & ซานต้า
    class SantaFlightController {
        constructor(sleighEl, physicsEngine, stageEl) {
            this.el = sleighEl;
            this.physics = physicsEngine;
            this.stage = stageEl;
            this.isFlying = false;
            this.startTime = 0;
            this.duration = 20000;
            this.direction = 1;
            this.baseY = 95;
            this.amplitudeY = 24;
            this.nextFlightTimer = null;

            this.el.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('santa');
                const rect = this.el.getBoundingClientRect();
                const cx = rect.left + rect.width * 0.35;
                const cy = rect.top + rect.height * 0.65;
                if (this.physics) {
                    this.physics.spawnSparkleBurst(cx, cy, '#fde047');
                }
                if (this.stage) {
                    spawnCatchableGifts(cx, cy, this.stage);
                }
                const innerWrapper = this.el.querySelector('.santa-action-wrapper');
                playMultiActionAnimation(innerWrapper, 'santa', 'right');
            });

            this.scheduleNextFlight(1500);
        }

        scheduleNextFlight(delayMs) {
            clearTimeout(this.nextFlightTimer);
            this.nextFlightTimer = setTimeout(() => {
                this.startFlight();
            }, delayMs);
        }

        forceFlyNow() {
            if (!this.isFlying) {
                clearTimeout(this.nextFlightTimer);
                this.startFlight();
            }
        }

        pickSecretBannerMessage() {
            const hour = new Date().getHours();
            const messages = [
                '🎄 KRUDREAM LAND ส่งความสุขให้คนเก่ง!',
                '✨ ขอให้สอบติดโรงเรียนในฝันทุกคนนะ!',
                '🎁 คลิกซานต้าแล้วรับกล่องคำทำนายเลย!'
            ];
            if (hour >= 0 && hour < 5) {
                messages.push('🌙 ดึกแล้วอย่าลืมพักผ่อนนะคนเก่ง!');
            }
            return messages[Math.floor(Math.random() * messages.length)];
        }

        startFlight() {
            const screenW = window.innerWidth;
            const screenH = window.innerHeight;
            const sleighW = screenW < 640 ? 295 : 455;

            this.isFlying = true;
            this.startTime = performance.now();
            this.duration = screenW < 640 ? 15000 : 21000;
            this.direction = Math.random() > 0.35 ? 1 : -1;

            if (this.direction === -1) {
                this.el.classList.add('flying-left');
            } else {
                this.el.classList.remove('flying-left');
            }

            const bannerEl = this.el.querySelector('.santa-secret-banner');
            const bannerTextEl = this.el.querySelector('.santa-secret-banner-text');
            if (bannerEl && bannerTextEl) {
                if (Math.random() < 0.35) {
                    bannerTextEl.textContent = this.pickSecretBannerMessage();
                    bannerEl.style.display = 'flex';
                } else {
                    bannerEl.style.display = 'none';
                }
            }

            this.baseY = Math.max(82, Math.min(screenH * 0.24, 90 + Math.random() * 85));
            this.amplitudeY = 16 + Math.random() * 18;
            const extraMargin = bannerEl && bannerEl.style.display === 'flex' ? 240 : 40;
            this.startX = this.direction === 1 ? -sleighW - extraMargin : screenW + extraMargin;
            this.endX = this.direction === 1 ? screenW + extraMargin : -sleighW - extraMargin;
            this.el.style.opacity = '1';
        }

        update(now) {
            if (!this.isFlying) return;

            const elapsed = now - this.startTime;
            const progress = elapsed / this.duration;

            if (progress >= 1) {
                this.isFlying = false;
                this.el.style.opacity = '0';
                this.scheduleNextFlight(7000 + Math.random() * 6000);
                return;
            }

            const currentX = this.startX + (this.endX - this.startX) * progress;
            const wavePhase = progress * Math.PI * 3.5;
            const currentY = this.baseY + Math.sin(wavePhase) * this.amplitudeY;
            const slopeAngle = Math.cos(wavePhase) * 4.5 * this.direction;
            const flipScale = this.direction === -1 ? -1 : 1;

            this.el.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) scaleX(${flipScale}) rotate(${slopeAngle.toFixed(2)}deg)`;

            if (this.physics && Math.random() < 0.35) {
                const tailOffsetX = this.direction === 1 ? 30 : (window.innerWidth < 640 ? 265 : 425);
                this.physics.sparkles.push({
                    x: currentX + tailOffsetX,
                    y: currentY + 55 + (Math.random() - 0.5) * 14,
                    vx: -this.direction * (0.4 + Math.random() * 0.8),
                    vy: (Math.random() - 0.5) * 0.6,
                    life: 0.9,
                    decay: 0.025,
                    size: 1.8 + Math.random() * 2,
                    color: Math.random() > 0.4 ? '#fde047' : '#ffffff'
                });
            }
        }

        destroy() {
            clearTimeout(this.nextFlightTimer);
            this.isFlying = false;
        }
    }

    function buildFairyLightsSVG() {
        const bulbColors = [
            { fill: '#fbbf24', cls: 'bulb-glow-gold' },
            { fill: '#e11d48', cls: 'bulb-glow-crimson' },
            { fill: '#10b981', cls: 'bulb-glow-emerald' },
            { fill: '#38bdf8', cls: 'bulb-glow-ice' }
        ];
        const count = Math.ceil(window.innerWidth / 55) + 2;
        let pathD = 'M 0 3 ';
        let bulbsHtml = '';

        for (let i = 0; i < count; i++) {
            const x1 = i * 55;
            const xMid = x1 + 27.5;
            const x2 = (i + 1) * 55;
            pathD += `Q ${xMid} 16, ${x2} 3 `;

            const c = bulbColors[i % bulbColors.length];
            bulbsHtml += `
                <g class="${c.cls}" style="transform-origin: ${xMid}px 16px;">
                    <circle cx="${xMid}" cy="17" r="10.5" fill="${c.fill}" opacity="0.24"/>
                    <rect x="${xMid - 2}" y="9" width="4" height="3.5" rx="0.9" fill="#1e293b"/>
                    <ellipse cx="${xMid}" cy="16.5" rx="3.4" ry="5" fill="${c.fill}"/>
                    <ellipse cx="${xMid - 0.8}" cy="15" rx="1.1" ry="1.9" fill="#ffffff" opacity="0.82"/>
                </g>
            `;
        }

        return `
            <svg width="100%" height="36" xmlns="http://www.w3.org/2000/svg">
                <path d="${pathD}" stroke="#1e293b" stroke-width="1.6" fill="none" opacity="0.68"/>
                ${bulbsHtml}
            </svg>
        `;
    }

    let bubbleTimeout = null;
    function showCharacterBubble(text, side = 'right') {
        const bubble = document.getElementById('kd-speech-bubble');
        if (!bubble) return;
        bubble.textContent = text;
        if (side === 'left') {
            bubble.classList.add('left-mode');
        } else {
            bubble.classList.remove('left-mode');
        }
        bubble.classList.add('visible');
        clearTimeout(bubbleTimeout);
        bubbleTimeout = setTimeout(() => {
            bubble.classList.remove('visible');
        }, 4200);
    }

    function syncFestiveNavbarOffsets() {
        const navEl = document.querySelector('nav.glass-nav, nav');
        let navBottom = window.innerWidth < 640 ? 64 : 72;
        if (navEl) {
            const rect = navEl.getBoundingClientRect();
            if (rect.height > 20 && rect.height < 220) {
                navBottom = Math.round(rect.bottom);
            }
        }
        document.documentElement.style.setProperty('--festive-nav-offset', `${navBottom}px`);
        document.documentElement.style.setProperty('--festive-controls-top', `${navBottom + 24}px`);
    }

    // 4. สร้างและติดตั้งเวทีแอนิเมชันคริสต์มาส + ผูกเหตุการณ์โต้ตอบทั้งหมด
    function mountFestiveStage() {
        if (!document.body) {
            pendingMountOnReady = true;
            return;
        }
        pendingMountOnReady = false;
        if (document.getElementById('festive-stage-container')) {
            syncFestiveNavbarOffsets();
            return;
        }

        syncFestiveNavbarOffsets();

        // Layer 0: Background Sky Stage (behind main content)
        const existingBgStage = document.getElementById('festive-bg-stage');
        if (existingBgStage) existingBgStage.remove();
        const bgStage = document.createElement('div');
        bgStage.id = 'festive-bg-stage';

        const bgCanvas = document.createElement('canvas');
        bgCanvas.id = 'festive-bg-canvas';
        const isSnowOn = localStorage.getItem('krudream_snow_enabled') !== 'false';
        bgCanvas.style.opacity = isSnowOn ? '1' : '0.45';
        bgStage.appendChild(bgCanvas);
        document.body.insertBefore(bgStage, document.body.firstChild);

        // Layer 3: Foreground Interactive Stage
        const stage = document.createElement('div');
        stage.id = 'festive-stage-container';

        const canvas = document.createElement('canvas');
        canvas.id = 'festive-physics-canvas';
        canvas.style.opacity = isSnowOn ? '1' : '0';
        stage.appendChild(canvas);

        // Layer 2: Under-nav Glowing Fairy Lights
        const existingLights = document.getElementById('festive-lights-bar');
        if (existingLights) existingLights.remove();
        const lightsBar = document.createElement('div');
        lightsBar.id = 'festive-lights-bar';
        lightsBar.className = 'festive-fairy-lights';
        lightsBar.innerHTML = buildFairyLightsSVG();
        document.body.appendChild(lightsBar);

        // Layer 4: Controls Bar (ปาหิมะ + เสียง + หิมะ)
        const existingControls = document.getElementById('festive-controls-bar');
        if (existingControls) existingControls.remove();
        const controlsBar = document.createElement('div');
        controlsBar.id = 'festive-controls-bar';
        controlsBar.className = 'festive-controls-bar';

        const snowballBtn = document.createElement('button');
        snowballBtn.type = 'button';
        snowballBtn.className = 'festive-pill-btn';
        snowballBtn.title = 'เปิด/ปิดโหมดปาบอลหิมะบนหน้าจอ';
        snowballBtn.innerHTML = '❄️ ปาหิมะ: ปิด';
        snowballBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            requestMotionPermissionIfNeeded();
            isSnowballMode = !isSnowballMode;
            snowballBtn.classList.toggle('active-snowball', isSnowballMode);
            snowballBtn.innerHTML = isSnowballMode ? '❄️ ปาหิมะ: เปิด' : '❄️ ปาหิมะ: ปิด';
            showCharacterBubble(
                isSnowballMode
                    ? '❄️ เปิดโหมดปาหิมะแล้ว! คลิกที่ว่างหรือปาใส่ตัวละครได้เลย!'
                    : 'ปิดโหมดปาหิมะเรียบร้อยจ้า',
                'right'
            );
        });
        controlsBar.appendChild(snowballBtn);

        const soundBtn = document.createElement('button');
        soundBtn.type = 'button';
        soundBtn.className = 'festive-pill-btn';
        soundBtn.title = 'เปิด/ปิดเสียงกระดิ่งคริสต์มาส';
        soundBtn.innerHTML = soundEngine.enabled ? '🔔 เสียง: เปิด' : '🔕 เสียง: ปิด';
        soundBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            requestMotionPermissionIfNeeded();
            const isNowOn = soundEngine.toggle();
            soundBtn.innerHTML = isNowOn ? '🔔 เสียง: เปิด' : '🔕 เสียง: ปิด';
        });
        controlsBar.appendChild(soundBtn);

        const snowToggleBtn = document.createElement('button');
        snowToggleBtn.type = 'button';
        snowToggleBtn.className = 'festive-pill-btn';
        snowToggleBtn.title = 'เปิด/ปิดเอฟเฟกต์หิมะตก';
        snowToggleBtn.innerHTML = isSnowOn ? '🌨️ หิมะ: เปิด' : '🌨️ หิมะ: ปิด';
        snowToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!activePhysicsEngine) return;
            const nextState = !activePhysicsEngine.snowEnabled;
            activePhysicsEngine.setSnowEnabled(nextState);
            snowToggleBtn.innerHTML = nextState ? '🌨️ หิมะ: เปิด' : '🌨️ หิมะ: ปิด';
        });
        controlsBar.appendChild(snowToggleBtn);

        document.body.appendChild(controlsBar);

        // [FEATURE 2] การ์ดป๊อปอัปคำทำนายจากกล่องของขวัญ (ติดบน document.body เพื่อให้แสดงเหนือทุก Modal)
        const existingFortuneModal = document.getElementById('festive-fortune-modal');
        if (existingFortuneModal) existingFortuneModal.remove();
        const fortuneModal = document.createElement('div');
        fortuneModal.id = 'festive-fortune-modal';
        fortuneModal.className = 'festive-fortune-modal';
        fortuneModal.innerHTML = `
            <div style="font-size: 32px; margin-bottom: 6px;">🎁✨</div>
            <div class="fortune-title" style="font-weight: 800; font-size: 15px; color: #b45309; margin-bottom: 8px;"></div>
            <div class="fortune-msg" style="font-size: 13px; line-height: 1.55; margin-bottom: 14px;"></div>
            <button type="button" class="close-fortune-btn" style="background: linear-gradient(135deg, #be123c, #047857); color: #fff; border: none; border-radius: 9999px; padding: 6px 18px; font-size: 12px; font-weight: 700; cursor: pointer;">
                รับคำอวยพร 💖
            </button>
        `;
        fortuneModal.querySelector('.close-fortune-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            fortuneModal.classList.remove('show');
        });
        document.body.appendChild(fortuneModal);

        // เลื่อนซานต้า
        const sleigh = document.createElement('div');
        sleigh.id = 'festive-santa-sleigh';
        sleigh.title = 'คลิกที่ซานต้าเพื่อโปรยกล่องคำทำนาย!';
        sleigh.innerHTML = `
            <div class="santa-action-wrapper" style="width:100%; height:100%; transform-origin: center; position: relative;">
                <div class="santa-secret-banner" style="display: none;">
                    <div class="santa-secret-banner-flag">
                        <span class="santa-secret-banner-text"></span>
                    </div>
                    <div class="santa-secret-banner-rope"></div>
                </div>
                ${ARTISTIC_SANTA_SLEIGH_SVG}
            </div>
        `;
        stage.appendChild(sleigh);

        // ZONE A: หมู่บ้านขั้วโลกมุมซ้ายล่าง
        const leftVillage = document.createElement('div');
        leftVillage.className = 'north-pole-left-village';
        leftVillage.innerHTML = NORTH_POLE_VILLAGE_SVG;
        stage.appendChild(leftVillage);

        // ZONE B: ต้นคริสต์มาส 3D + บ้านขนมปังขิง + Gingerbread Man + ครูดรีม มุมขวาล่าง
        const rightCorner = document.createElement('div');
        rightCorner.className = 'krudream-right-corner';
        rightCorner.innerHTML = KRUDREAM_AND_VILLAGE_RIGHT_SVG;
        stage.appendChild(rightCorner);

        const bubble = document.createElement('div');
        bubble.id = 'kd-speech-bubble';
        bubble.className = 'kd-speech-bubble';
        bubble.textContent = 'Merry Christmas! ขอให้ได้คะแนนเต็มทุกวิชาเลยนะ!';
        stage.appendChild(bubble);

        document.body.appendChild(stage);

        const physics = new FestivePhysicsEngine(canvas, bgCanvas);
        activePhysicsEngine = physics;
        const santaFlight = new SantaFlightController(sleigh, physics, stage);

        const scrollParallaxHandler = () => {
            const sy = window.scrollY || 0;
            physics.scrollY = sy;
            const shift = Math.min(18, sy * 0.04);
            leftVillage.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
            rightCorner.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
        };
        window.addEventListener('scroll', scrollParallaxHandler, { passive: true });

        // ผูกคลิกโต้ตอบ: ครูดรีม
        const kdChar = document.getElementById('krudreamCharacter');
        if (kdChar) {
            kdChar.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('krudream');
                physics.spawnSparkleBurst(e.clientX, e.clientY - 15, '#fbbf24');
                playMultiActionAnimation(kdChar, 'krudream', 'right');
            });
        }

        // ผูกคลิกโต้ตอบ: มนุษย์ขนมปังขิง
        const gingerChar = document.getElementById('festiveGingerbread');
        if (gingerChar) {
            gingerChar.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('gingerbread');
                physics.spawnSparkleBurst(e.clientX, e.clientY - 10, '#f59e0b');
                playMultiActionAnimation(gingerChar, 'gingerbread', 'right');
            });
        }

        // [FEATURE 6] ผูกคลิกโต้ตอบ: บ้านขนมปังขิง (เปิด/ปิดประตู + เจ้าเหมียวคุกกี้)
        const gingerHouse = document.getElementById('festiveGingerHouse');
        if (gingerHouse) {
            gingerHouse.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpened = gingerHouse.classList.toggle('door-opened');
                soundEngine.playCharacterNote('gingerHouse');
                physics.spawnSparkleBurst(e.clientX, e.clientY - 15, '#fde047');
                showCharacterBubble(
                    isOpened
                        ? 'เมี๊ยว~ ยินดีต้อนรับสู่บ้านขนมปังขิงอันแสนอบอุ่น!'
                        : 'ปิดประตูกันลมหนาวเรียบร้อย~',
                    'right'
                );
            });
        }

        // ผูกคลิกโต้ตอบ: ต้นคริสต์มาส 3D (จุดไฟ 3 ระดับ + ดาวตกอวยพร)
        const treeChar = document.getElementById('festive3DTree');
        let treeClickCount = 0;
        if (treeChar) {
            treeChar.addEventListener('click', (e) => {
                e.stopPropagation();
                treeClickCount += 1;
                const level = treeClickCount % 3;

                treeChar.classList.remove('tree-glow-lv1', 'tree-glow-lv2');
                if (level === 1) {
                    treeChar.classList.add('tree-glow-lv1');
                    soundEngine.playCharacterNote('tree');
                    physics.spawnSparkleBurst(e.clientX, e.clientY - 25, '#fde047');
                    playMultiActionAnimation(treeChar, 'tree', 'right', '✨ จุดไฟต้นคริสต์มาสระดับที่ 1! กดอีก 2 ครั้งเพื่อเรียกพรดาวตก!');
                } else if (level === 2) {
                    treeChar.classList.add('tree-glow-lv2');
                    soundEngine.playCharacterNote('tree');
                    physics.spawnSparkleBurst(e.clientX, e.clientY - 30, '#38bdf8');
                    playMultiActionAnimation(treeChar, 'tree', 'right', '🌟 สว่างไสวระดับที่ 2! อีกครั้งเดียวดาวตกจะมาแล้ว!');
                } else {
                    soundEngine.playCharacterNote('wishStar');
                    physics.spawnShootingStar();
                    physics.spawnSparkleBurst(e.clientX, e.clientY - 35, '#ffffff');
                    const blessing = WISH_STAR_BLESSINGS[Math.floor(Math.random() * WISH_STAR_BLESSINGS.length)];
                    playMultiActionAnimation(treeChar, 'tree', 'right', blessing);
                }
            });
        }

        // ผูกคลิกโต้ตอบ: หมีขั้วโลกมุมซ้ายล่าง
        const polarBear = document.getElementById('festivePolarBear');
        if (polarBear) {
            polarBear.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('polarBear');
                physics.spawnSparkleBurst(e.clientX, e.clientY - 15, '#38bdf8');
                playMultiActionAnimation(polarBear, 'polarBear', 'left');
            });
        }

        // ผูกคลิกโต้ตอบ: ตุ๊กตาหิมะมุมซ้ายล่าง
        const snowman = document.getElementById('festiveSnowman');
        if (snowman) {
            snowman.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('snowman');
                physics.spawnSparkleBurst(e.clientX, e.clientY - 15, '#bae6fd');
                playMultiActionAnimation(snowman, 'snowman', 'left');
            });
        }

        // [FEATURE 6] ผูกคลิกโต้ตอบ: กระท่อมน้ำแข็ง Igloo (เปิดไฟอุ่น)
        const igloo = document.getElementById('festiveIgloo');
        if (igloo) {
            igloo.addEventListener('click', (e) => {
                e.stopPropagation();
                igloo.classList.toggle('is-open');
                soundEngine.playCharacterNote('igloo');
                physics.spawnSparkleBurst(e.clientX, e.clientY - 15, '#e0f2fe');
                playMultiActionAnimation(igloo, 'igloo', 'left');
            });
        }

        // [FEATURE 1] ผูกเหตุการณ์ปาบอลหิมะเมื่อเปิดโหมดปาหิมะ
        const documentClickHandler = (e) => {
            if (!isSnowballMode || !e.target || typeof e.target.closest !== 'function') return;
            if (e.target.closest('button, a, input, textarea, select, [role="button"], [onclick], .hitech-card, .exam-card-hover, .swal2-container')) {
                return;
            }
            physics.throwSnowball(e.clientX, e.clientY);
        };
        document.addEventListener('click', documentClickHandler);

        // [FEATURE 4] ละอองดาวตามปลายเมาส์
        let lastTrailTime = 0;
        const mouseMoveHandler = (e) => {
            const now = performance.now();
            if (now - lastTrailTime > 45) {
                lastTrailTime = now;
                physics.spawnCursorTrail(e.clientX, e.clientY);
            }
        };
        window.addEventListener('mousemove', mouseMoveHandler, { passive: true });

        // [FEATURE 5] พายุหิมะลับเมื่อพิมพ์ "snow" หรือ "hoho" หรือเขย่ามือถือ
        let keyBuffer = '';
        const activateSecretBlizzard = () => {
            physics.triggerBlizzard(5000);
            soundEngine.playCharacterNote('blizzard');
            santaFlight.forceFlyNow();
            showCharacterBubble('🌨️ พายุหิมะมหัศจรรย์มาแล้ว! ซานต้ากำลังบินมา!', 'right');
        };

        const keyDownHandler = (e) => {
            if (!e.target) return;
            const tag = (e.target.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
            if (e.key && e.key.length === 1) {
                keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-8);
                if (keyBuffer.endsWith('snow') || keyBuffer.endsWith('hoho')) {
                    keyBuffer = '';
                    activateSecretBlizzard();
                }
            }
        };
        window.addEventListener('keydown', keyDownHandler);

        let lastShakeTime = 0;
        const deviceMotionHandler = (e) => {
            const acc = e.accelerationIncludingGravity;
            if (!acc) return;
            const totalForce = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
            if (totalForce > 36 && performance.now() - lastShakeTime > 6000) {
                lastShakeTime = performance.now();
                activateSecretBlizzard();
            }
        };

        function requestMotionPermissionIfNeeded() {
            if (isMotionPermissionBound) return;
            isMotionPermissionBound = true;
            if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
                DeviceMotionEvent.requestPermission()
                    .then((state) => {
                        if (state === 'granted') {
                            window.addEventListener('devicemotion', deviceMotionHandler);
                        }
                    })
                    .catch(() => { /* ผู้ใช้ปฏิเสธสิทธิ์ */ });
            }
        }

        if (typeof DeviceMotionEvent === 'undefined' || typeof DeviceMotionEvent.requestPermission !== 'function') {
            window.addEventListener('devicemotion', deviceMotionHandler);
        }

        clearTimeout(welcomeBubbleTimer);
        welcomeBubbleTimer = setTimeout(() => {
            showCharacterBubble('Merry Christmas! ครูดรีมเป็นกำลังใจให้นะ!', 'right');
        }, 1200);

        resizeHandler = () => {
            syncFestiveNavbarOffsets();
            physics.resize();
            lightsBar.innerHTML = buildFairyLightsSVG();
        };
        window.addEventListener('resize', resizeHandler);

        function loop(now) {
            physics.updateAndDraw();
            santaFlight.update(now);
            mainAnimationFrameId = requestAnimationFrame(loop);
        }
        mainAnimationFrameId = requestAnimationFrame(loop);

        stage._cleanup = () => {
            if (mainAnimationFrameId) {
                cancelAnimationFrame(mainAnimationFrameId);
                mainAnimationFrameId = null;
            }
            santaFlight.destroy();
            if (resizeHandler) {
                window.removeEventListener('resize', resizeHandler);
                resizeHandler = null;
            }
            document.removeEventListener('click', documentClickHandler);
            window.removeEventListener('mousemove', mouseMoveHandler);
            window.removeEventListener('keydown', keyDownHandler);
            window.removeEventListener('devicemotion', deviceMotionHandler);
            window.removeEventListener('scroll', scrollParallaxHandler);
            const fm = document.getElementById('festive-fortune-modal');
            if (fm) fm.remove();
            const bg = document.getElementById('festive-bg-stage');
            if (bg) bg.remove();
            const lb = document.getElementById('festive-lights-bar');
            if (lb) lb.remove();
            const cb = document.getElementById('festive-controls-bar');
            if (cb) cb.remove();
            activePhysicsEngine = null;
            isSnowballMode = false;
            isMotionPermissionBound = false;
            clearTimeout(welcomeBubbleTimer);
            welcomeBubbleTimer = null;
            clearTimeout(bubbleTimeout);
            clearTimeout(fortuneAutoCloseTimer);
        };
    }

    function unmountFestiveStage() {
        const stage = document.getElementById('festive-stage-container');
        if (stage) {
            if (typeof stage._cleanup === 'function') stage._cleanup();
            stage.remove();
        }
        ['festive-fortune-modal', 'festive-bg-stage', 'festive-lights-bar', 'festive-controls-bar'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.remove();
        });
    }

    function applyTheme(themeName, { persist = true } = {}) {
        const normalized = normalizeThemeName(themeName);
        if (persist) {
            localStorage.setItem(THEME_CACHE_KEY, normalized);
        }

        if (normalized === 'christmas') {
            document.documentElement.classList.add('theme-christmas');
            mountFestiveStage();
        } else {
            document.documentElement.classList.remove('theme-christmas');
            pendingMountOnReady = false;
            unmountFestiveStage();
        }

        window.dispatchEvent(new CustomEvent('krudream-theme-changed', { detail: { theme: normalized } }));
    }

    // ตั้งค่าธีมเริ่มต้นบน <html> ทันทีเพื่อลดอาการกะพริบ (Flicker)
    const initialTheme = getStoredOrDefaultTheme();
    if (initialTheme === 'christmas') {
        document.documentElement.classList.add('theme-christmas');
    }

    function initThemeManager() {
        const themeToApply = pendingMountOnReady ? 'christmas' : getStoredOrDefaultTheme();
        applyTheme(themeToApply, { persist: localStorage.getItem(THEME_CACHE_KEY) !== null });
        syncThemeFromDatabase();
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', initThemeManager);
    } else {
        initThemeManager();
    }

    function extractThemeFromRows(rows) {
        if (!Array.isArray(rows) || rows.length === 0) return null;
        const findByKey = (targetKey) => rows.find(r =>
            r && (r.key === targetKey || r.setting_key === targetKey || r.id === targetKey)
        );
        const targetRow = findByKey(DB_THEME_KEY) || findByKey('active_theme');
        if (!targetRow) return null;
        return targetRow.setting_value || targetRow.value || targetRow.theme || null;
    }

    async function syncThemeFromDatabase() {
        if (themeSyncInFlight) return null;
        themeSyncInFlight = true;
        try {
            const client = getSupabaseClient();
            if (!client) return null;

            // ดึงค่าธีมแบบปลอดภัยด้วย select('*') เพื่อรองรับทุกโครงสร้างตาราง system_settings
            const { data, error } = await client
                .from('system_settings')
                .select('*')
                .limit(50);

            if (!error && Array.isArray(data) && data.length > 0) {
                const dbTheme = extractThemeFromRows(data);
                if (dbTheme) {
                    applyTheme(dbTheme);
                }
            }

            // ฟังการเปลี่ยนแปลง Real-time จากตาราง system_settings (กันการ subscribe ซ้ำ)
            if (!themeSyncChannel) {
                themeSyncChannel = client
                    .channel('global-theme-sync')
                    .on('postgres_changes', {
                        event: '*',
                        schema: 'public',
                        table: 'system_settings'
                    }, (payload) => {
                        const row = payload.new;
                        if (!row) return;
                        const rowKey = row.key || row.setting_key || row.id;
                        if (rowKey === DB_THEME_KEY || rowKey === 'active_theme') {
                            const nextVal = row.setting_value || row.value || row.theme;
                            if (nextVal) {
                                applyTheme(nextVal);
                            }
                        }
                    })
                    .subscribe();
            }

            return getStoredOrDefaultTheme();
        } catch (err) {
            console.warn('GlobalThemeManager sync info:', err.message);
            return null;
        } finally {
            themeSyncInFlight = false;
        }
    }

    // ฟังก์ชันสำหรับหน้า Admin กดบันทึกเปลี่ยนธีมทั่วทั้งระบบ (รองรับหลายโครงสร้างตาราง กัน Error 23502 / 42703 / 42P10)
    async function saveThemeToDatabase(themeName) {
        const normalized = normalizeThemeName(themeName);
        applyTheme(normalized);

        const client = getSupabaseClient();
        if (!client) {
            throw new Error('ไม่พบการเชื่อมต่อ Supabase');
        }

        const nowIso = new Date().toISOString();
        const attempts = [
            {
                payload: { key: DB_THEME_KEY, value: normalized, setting_key: DB_THEME_KEY, setting_value: normalized, updated_at: nowIso },
                onConflict: 'key'
            },
            {
                payload: { key: DB_THEME_KEY, value: normalized, setting_key: DB_THEME_KEY, setting_value: normalized, updated_at: nowIso },
                onConflict: 'setting_key'
            },
            {
                payload: { setting_key: 'active_theme', setting_value: normalized, updated_at: nowIso },
                onConflict: 'setting_key'
            },
            {
                payload: { key: DB_THEME_KEY, value: normalized, updated_at: nowIso },
                onConflict: 'key'
            }
        ];

        let lastError = null;
        for (const attempt of attempts) {
            const { error } = await client
                .from('system_settings')
                .upsert(attempt.payload, { onConflict: attempt.onConflict });
            if (!error) {
                return normalized;
            }
            lastError = error;
            // หยุดลองซ้ำหากไม่ใช่ข้อผิดพลาดด้านคอลัมน์/constraint
            const code = String(error.code || '');
            if (!['23502', '42703', '42P10', 'PGRST204'].includes(code)) {
                break;
            }
        }

        throw lastError || new Error('ไม่สามารถบันทึกธีมลงฐานข้อมูลได้');
    }

    window.GlobalThemeManager = {
        applyTheme,
        saveThemeToDatabase,
        syncThemeFromDatabase,
        setSupabaseClient,
        syncNavbarOffsets: syncFestiveNavbarOffsets,
        getCurrentTheme: () => getStoredOrDefaultTheme(),
        spawnSparkle: (x, y, color = '#fde047') => {
            if (activePhysicsEngine) {
                activePhysicsEngine.spawnSparkleBurst(x, y, color);
            }
        },
        showToastGreeting: (msg, side = 'right') => {
            showCharacterBubble(msg, side);
        }
    };
})();
