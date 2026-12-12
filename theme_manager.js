// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (3D Storybook Art Edition + Interactive Mini-Games)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';
    const SOUND_CACHE_KEY = 'krudream_festive_sound';

    let mainAnimationFrameId = null;
    let resizeHandler = null;
    let activePhysicsEngine = null;
    let isSnowballMode = false;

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
2. FESTIVE STAGE & 3D ART CHARACTER ANIMATIONS
           ========================================================= */
        #festive-stage-container {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 9998;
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

        /* แถบปุ่มควบคุมมุมขวาบน (เสียง + โหมดปาหิมะ) */
        .festive-controls-bar {
            position: fixed;
            top: 94px;
            right: 14px;
            pointer-events: auto;
            z-index: 10000;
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
                top: 86px;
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
            top: 64px;
            left: 0;
            width: 100%;
            height: 26px;
            pointer-events: none;
            z-index: 9997;
            overflow: hidden;
        }
        @media (min-width: 640px) {
            .festive-fairy-lights {
                top: 72px;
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
            z-index: 9999;
            transform-origin: bottom left;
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
            z-index: 9999;
            transform-origin: bottom right;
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
            z-index: 10000;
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
            z-index: 9999;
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
            background-image:
                radial-gradient(circle at top right, rgba(127, 29, 29, 0.08), transparent 45%),
                radial-gradient(circle at bottom left, rgba(6, 78, 59, 0.08), transparent 45%);
        }
        html.dark.theme-christmas body {
            background-image:
                radial-gradient(circle at top right, rgba(136, 19, 55, 0.16), transparent 48%),
                radial-gradient(circle at bottom left, rgba(4, 47, 46, 0.18), transparent 48%);
        }
        html.theme-christmas .glass-nav {
            border-bottom: 1.5px solid rgba(153, 27, 27, 0.45) !important;
            box-shadow: 0 8px 25px -5px rgba(88, 10, 28, 0.14) !important;
        }
        html.theme-christmas .festive-top-bar {
            background: linear-gradient(90deg, #5c0a1e 0%, #881337 30%, #b45309 50%, #064e3b 75%, #022c22 100%) !important;
        }
        html.theme-christmas .festive-banner-bg {
            background: linear-gradient(125deg, #4c0519 0%, #7f1d1d 45%, #064e3b 100%) !important;
            border: 1px solid rgba(251, 191, 36, 0.35) !important;
            box-shadow: 0 20px 42px -12px rgba(76, 5, 25, 0.45) !important;
        }
        html.theme-christmas .hitech-card {
            border-color: rgba(159, 18, 57, 0.25) !important;
        }
        html.dark.theme-christmas .hitech-card {
            border-color: rgba(159, 18, 57, 0.32) !important;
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
        html.theme-christmas .festive-only {
            display: inline-flex !important;
        }
        html:not(.theme-christmas) .festive-only {
            display: none !important;
        }
    `;
    document.head.appendChild(styleEl);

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
                    <stop offset="45%" stop-color="#f59e0b" stop-opacity="0.45"/>
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="gingerCookie3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#d97706"/>
                    <stop offset="55%" stop-color="#b45309"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </linearGradient>
                <linearGradient id="gingerRoof3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#be123c"/>
                    <stop offset="60%" stop-color="#881337"/>
                    <stop offset="100%" stop-color="#4c0519"/>
                </linearGradient>
                <radialGradient id="kdSkin3D" cx="38%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#fff1f2"/>
                    <stop offset="60%" stop-color="#ffe4e6"/>
                    <stop offset="100%" stop-color="#fecdd3"/>
                </radialGradient>
                <linearGradient id="kdHairDark3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#334155"/>
                    <stop offset="55%" stop-color="#0f172a"/>
                    <stop offset="100%" stop-color="#020617"/>
                </linearGradient>
                <linearGradient id="kdFestiveCoat3D" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#e11d48"/>
                    <stop offset="50%" stop-color="#9f1239"/>
                    <stop offset="100%" stop-color="#4c0519"/>
                </linearGradient>
            </defs>

            <!-- ================= 1. ต้นคริสต์มาส 3D (กดเพื่อจุดไฟต้นไม้ได้) ================= -->
            <g class="corner-tree-group" id="festiveCornerTree">
                <ellipse cx="64" cy="196" rx="44" ry="7" fill="rgba(6, 78, 59, 0.28)"/>
                <rect x="57" y="176" width="14" height="19" rx="2" fill="#78350f"/>
                <rect x="65" y="176" width="6" height="19" fill="#451a03" opacity="0.55"/>

                <path d="M64 106 L22 178 C42 183, 86 183, 106 178 Z" fill="url(#treeTier3D_2)"/>
                <path d="M22 178 Q38 182 52 178 Q66 183 82 178 Q94 181 106 178" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round" fill="none"/>
                <path d="M64 78 L29 140 C46 144, 82 144, 99 140 Z" fill="url(#treeTier3D_1)"/>
                <path d="M29 140 Q46 144 64 140 Q82 144 99 140" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round" fill="none"/>
                <path d="M64 52 L36 102 C50 106, 78 106, 92 102 Z" fill="url(#treeTier3D_2)"/>
                <path d="M36 102 Q50 105 64 102 Q78 105 92 102" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" fill="none"/>
                <path d="M64 32 L44 68 C55 71, 73 71, 84 68 Z" fill="url(#treeTier3D_1)"/>

                <path d="M48 64 Q64 72 80 63" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                <path d="M40 98 Q64 110 88 96" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" fill="none"/>
                <path d="M32 136 Q64 150 96 134" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round" fill="none"/>
                <path d="M25 173 Q64 188 103 171" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" fill="none"/>

                <circle cx="54" cy="78" r="4.5" fill="url(#ornamentRed3D)"/>
                <circle cx="74" cy="84" r="4.2" fill="url(#ornamentGold3D)"/>
                <circle cx="46" cy="116" r="5" fill="url(#ornamentGold3D)"/>
                <circle cx="66" cy="122" r="5.2" fill="url(#ornamentBlue3D)"/>
                <circle cx="82" cy="115" r="4.8" fill="url(#ornamentRed3D)"/>
                <circle cx="38" cy="156" r="5.5" fill="url(#ornamentRed3D)"/>
                <circle cx="58" cy="162" r="5.5" fill="url(#ornamentGold3D)"/>
                <circle cx="76" cy="158" r="5.2" fill="url(#ornamentBlue3D)"/>
                <circle cx="91" cy="154" r="4.8" fill="url(#ornamentGold3D)"/>

                <circle class="tree-light-blink-1" cx="63" cy="54" r="2.2" fill="#fef08a"/>
                <circle class="tree-light-blink-2" cx="51" cy="94" r="2.2" fill="#f87171"/>
                <circle class="tree-light-blink-3" cx="75" cy="96" r="2.2" fill="#7dd3fc"/>
                <circle class="tree-light-blink-1" cx="56" cy="134" r="2.4" fill="#fef08a"/>
                <circle class="tree-light-blink-2" cx="72" cy="138" r="2.4" fill="#fde047"/>
                <circle class="tree-light-blink-3" cx="47" cy="172" r="2.5" fill="#f87171"/>
                <circle class="tree-light-blink-1" cx="68" cy="174" r="2.5" fill="#fef08a"/>
                <circle class="tree-light-blink-2" cx="85" cy="171" r="2.4" fill="#7dd3fc"/>

                <g class="tree-star-glow">
                    <circle cx="64" cy="26" r="14" fill="url(#starHalo3D)"/>
                    <polygon points="64,13 67.5,21 76,22 69.5,27.5 71.5,36 64,31.5 56.5,36 58.5,27.5 52,22 60.5,21" fill="#fde047" stroke="#f59e0b" stroke-width="1"/>
                </g>
            </g>

            <!-- ================= 2. บ้านขนมปังขิง 3D (กดเปิดประตูได้!) ================= -->
            <g class="ginger-house-group" id="festiveGingerHouse" transform="translate(114, 102)" title="คลิกเปิด/ปิดประตูบ้านขนมปังขิง!">
                <ellipse cx="47" cy="94" rx="44" ry="6" fill="rgba(120, 53, 15, 0.22)"/>
                <rect x="13" y="42" width="68" height="50" rx="5" fill="url(#gingerCookie3D)"/>
                <path d="M13 42 L81 42 L81 48 L13 48 Z" fill="#fffbeb"/>
                <circle cx="19" cy="48" r="2.5" fill="#ffffff"/><circle cx="29" cy="48" r="2.5" fill="#ffffff"/>
                <circle cx="39" cy="48" r="2.5" fill="#ffffff"/><circle cx="49" cy="48" r="2.5" fill="#ffffff"/>
                <circle cx="59" cy="48" r="2.5" fill="#ffffff"/><circle cx="69" cy="48" r="2.5" fill="#ffffff"/>
                <circle cx="75" cy="48" r="2.5" fill="#ffffff"/>
                <polygon points="7,44 47,12 87,44" fill="url(#gingerRoof3D)"/>
                <path d="M10 43 L47 14 L84 43" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <circle cx="47" cy="11" r="4.5" fill="#fbbf24"/>
                <circle cx="47" cy="11" r="2" fill="#e11d48"/>

                <rect x="20" y="54" width="14" height="14" rx="2.5" fill="#fef08a" stroke="#ffffff" stroke-width="2" class="warm-window-glow"/>
                <line x1="27" y1="54" x2="27" y2="68" stroke="#b45309" stroke-width="1.3"/>
                <line x1="20" y1="61" x2="34" y2="61" stroke="#b45309" stroke-width="1.3"/>

                <rect x="60" y="54" width="14" height="14" rx="2.5" fill="#fef08a" stroke="#ffffff" stroke-width="2" class="warm-window-glow"/>
                <line x1="67" y1="54" x2="67" y2="68" stroke="#b45309" stroke-width="1.3"/>
                <line x1="60" y1="61" x2="74" y2="61" stroke="#b45309" stroke-width="1.3"/>

                <!-- โพรงประตูด้านใน + น้องแมวแอบโผล่เมื่อเปิดประตู -->
                <path d="M37 92 L37 74 C37 68, 57 68, 57 74 L57 92 Z" fill="#290f02"/>
                <g class="ginger-kitty-peek">
                    <circle cx="47" cy="83" r="6" fill="#fef3c7"/>
                    <polygon points="42,79 44,74 46,79" fill="#d97706"/>
                    <polygon points="52,79 50,74 48,79" fill="#d97706"/>
                    <circle cx="45" cy="83" r="1" fill="#0f172a"/>
                    <circle cx="49" cy="83" r="1" fill="#0f172a"/>
                </g>

                <!-- บานประตูขนมปังขิงที่พับเปิดได้ -->
                <g class="ginger-door-leaf">
                    <path d="M37 92 L37 74 C37 68, 57 68, 57 74 L57 92 Z" fill="#92400e" stroke="#ffffff" stroke-width="1.8"/>
                    <circle cx="52" cy="83" r="1.8" fill="#fde047"/>
                </g>
            </g>

            <!-- ================= 3. GINGERBREAD MAN 3D ================= -->
            <g class="gingerbread-group" id="festiveGingerbread">
                <ellipse cx="244" cy="196" rx="18" ry="4.5" fill="rgba(120, 53, 15, 0.24)"/>
                <path d="M235 174 L232 193" stroke="url(#gingerCookie3D)" stroke-width="6.5" stroke-linecap="round"/>
                <path d="M231 193 Q234 195 237 193" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
                <path d="M253 174 L256 193" stroke="url(#gingerCookie3D)" stroke-width="6.5" stroke-linecap="round"/>
                <path d="M252 193 Q255 195 258 193" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
                <path d="M225 157 Q244 163 263 157" stroke="url(#gingerCookie3D)" stroke-width="6" stroke-linecap="round" fill="none"/>
                <path d="M224 156.5 Q222 158.5 224 160.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
                <path d="M264 156.5 Q266 158.5 264 160.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
                <ellipse cx="244" cy="164" rx="12" ry="13.5" fill="url(#gingerCookie3D)"/>
                <path d="M236 154 Q244 158 252 154" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                <circle cx="244" cy="162" r="2.2" fill="#e11d48"/>
                <circle cx="244" cy="169" r="2.2" fill="#0284c7"/>
                <circle cx="244" cy="141" r="12.5" fill="url(#gingerCookie3D)"/>
                <path d="M234 134 Q244 138 254 134" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                <circle cx="239.5" cy="139.5" r="1.6" fill="#0f172a"/>
                <circle cx="248.5" cy="139.5" r="1.6" fill="#0f172a"/>
                <circle cx="236.5" cy="143" r="2.2" fill="#fb7185" opacity="0.7"/>
                <circle cx="251.5" cy="143" r="2.2" fill="#fb7185" opacity="0.7"/>
                <path d="M240 145.5 Q244 149 248 145.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
            </g>

            <!-- ================= 4. ครูดรีม (KRUDREAM) 3D ART ================= -->
            <g class="krudream-character-root" id="festiveKrudreamCharacter">
                <ellipse cx="325" cy="196" rx="34" ry="6.5" fill="rgba(76, 5, 25, 0.26)"/>
                <rect x="309" y="158" width="12" height="32" rx="5.5" fill="#1e293b"/>
                <rect x="329" y="158" width="12" height="32" rx="5.5" fill="#0f172a"/>
                <path d="M306 187 L322 187 L322 195 L305 195 C304 191, 305 187, 306 187 Z" fill="#881337"/>
                <path d="M328 187 L344 187 C345 187, 346 191, 345 195 L328 195 Z" fill="#7f1d1d"/>
                <path d="M304 118 L346 118 L352 162 L298 162 Z" fill="url(#kdFestiveCoat3D)"/>
                <path d="M300 158 Q325 164 350 158 L351 165 Q325 170 299 165 Z" fill="#ffffff"/>
                <path d="M312 118 L325 135 L338 118" stroke="#fbbf24" stroke-width="2.5" fill="none"/>
                <circle cx="325" cy="138" r="2.2" fill="#fde047"/>
                <circle cx="325" cy="148" r="2.2" fill="#fde047"/>
                <path d="M342 124 L356 142 L346 146 L337 132 Z" fill="url(#kdFestiveCoat3D)"/>
                <circle cx="352" cy="145" r="5" fill="url(#kdSkin3D)"/>

                <g class="kd-waving-arm">
                    <path d="M306 122 L287 103 L294 97 L312 115 Z" fill="url(#kdFestiveCoat3D)"/>
                    <circle cx="290" cy="99" r="5.5" fill="url(#kdSkin3D)"/>
                    <path d="M288 95 L286 90 M290 94 L290 89 M293 95 L295 91" stroke="url(#kdSkin3D)" stroke-width="2" stroke-linecap="round"/>
                </g>

                <g class="kd-head-group">
                    <path class="kd-ponytail-hair" d="M346 66 C366 64, 376 88, 366 114 C362 98, 355 86, 345 78 Z" fill="url(#kdHairDark3D)"/>
                    <circle cx="347" cy="67" r="3.5" fill="#e11d48"/>
                    <rect x="319" y="88" width="12" height="12" rx="5" fill="url(#kdSkin3D)"/>
                    <ellipse cx="325" cy="72" rx="22" ry="20" fill="url(#kdSkin3D)"/>
                    <circle cx="303" cy="74" r="5" fill="#ffe4e6"/>
                    <circle cx="347" cy="74" r="5" fill="#ffe4e6"/>
                    <ellipse cx="312" cy="77" rx="4.2" ry="2.5" fill="#fb7185" opacity="0.45"/>
                    <ellipse cx="338" cy="77" rx="4.2" ry="2.5" fill="#fb7185" opacity="0.45"/>
                    <ellipse cx="316" cy="72" rx="3.4" ry="4" fill="#0f172a"/>
                    <circle cx="317.2" cy="70.5" r="1.4" fill="#ffffff"/>
                    <ellipse cx="334" cy="72" rx="3.4" ry="4" fill="#0f172a"/>
                    <circle cx="335.2" cy="70.5" r="1.4" fill="#ffffff"/>
                    <path d="M320 80 Q325 85 330 80" stroke="#be123c" stroke-width="2" stroke-linecap="round" fill="none"/>
                    <path d="M303 67 C305 47, 345 47, 347 67 C340 58, 328 57, 323 65 C318 57, 309 59, 303 67 Z" fill="url(#kdHairDark3D)"/>
                    <path d="M305 56 C312 34, 340 34, 347 54 C332 50, 316 51, 305 56 Z" fill="#be123c"/>
                    <rect x="303" y="51" width="46" height="7.5" rx="3.7" fill="#ffffff"/>
                    <g class="kd-santa-pom">
                        <circle cx="349" cy="44" r="5.5" fill="#ffffff"/>
                        <circle cx="349" cy="44" r="6.5" fill="#fde047" opacity="0.25"/>
                    </g>
                </g>
            </g>
        </svg>
    `;

    const FAIRY_LIGHTS_SVG = `
        <svg viewBox="0 0 1200 28" preserveAspectRatio="none" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 4 Q150 20 300 4 T600 4 T900 4 T1200 4" stroke="#d97706" stroke-width="1.6" fill="none" opacity="0.7"/>
            <g class="bulb-glow-gold"><circle cx="150" cy="12" r="4" fill="#fde047"/><rect x="148" y="6" width="4" height="3" rx="1" fill="#334155"/></g>
            <g class="bulb-glow-crimson"><circle cx="300" cy="4" r="4" fill="#f43f5e"/><rect x="298" y="0" width="4" height="3" rx="1" fill="#334155"/></g>
            <g class="bulb-glow-emerald"><circle cx="450" cy="12" r="4" fill="#34d399"/><rect x="448" y="6" width="4" height="3" rx="1" fill="#334155"/></g>
            <g class="bulb-glow-ice"><circle cx="600" cy="4" r="4" fill="#7dd3fc"/><rect x="598" y="0" width="4" height="3" rx="1" fill="#334155"/></g>
            <g class="bulb-glow-gold"><circle cx="750" cy="12" r="4" fill="#fde047"/><rect x="748" y="6" width="4" height="3" rx="1" fill="#334155"/></g>
            <g class="bulb-glow-crimson"><circle cx="900" cy="4" r="4" fill="#f43f5e"/><rect x="898" y="0" width="4" height="3" rx="1" fill="#334155"/></g>
            <g class="bulb-glow-emerald"><circle cx="1050" cy="12" r="4" fill="#34d399"/><rect x="1048" y="6" width="4" height="3" rx="1" fill="#334155"/></g>
        </svg>
    `;

    // =========================================================================
    // [FEATURE 1 & 2] PHYSICS ENGINE + กองหิมะสะสมบนพื้น + กล่องของขวัญหล่น + ปาหิมะ
    // =========================================================================
    class FestivePhysicsEngine {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas ? canvas.getContext('2d') : null;
            this.width = 0;
            this.height = 0;
            this.dpr = Math.min(window.devicePixelRatio || 1, 2);

            this.snowflakes = [];
            this.sparkles = [];
            this.snowballs = []; // [FEATURE 1] ก้อนหิมะที่ผู้เล่นปา
            this.fallingGifts = []; // [FEATURE 2] กล่องของขวัญหล่นลงมาให้กดรับ
            this.groundSnowHeights = []; // [FEATURE 1] ความสูงกองหิมะสะสมตามแนวนอน
            this.groundCellWidth = 10;

            this.mouse = { x: -999, y: -999, vx: 0, vy: 0, active: false };
            this.blizzardBoost = 0;
            this.giftSpawnTimer = 0;
            this.giftsCollectedCount = 0;
            this.treeGlowLevel = 0;

            this.fortuneQuotes = [
                'ปีนี้เกรดพุ่งทะลุเป้า สอบติดคณะในฝันแน่นอน!',
                'พลังสมองแจ่มใส อ่านทบทวนอะไรก็จำได้แม่นยำ!',
                'โชคลาภด้านการเรียนมาแรง คะแนนสอบเซอร์ไพรส์สุดๆ!',
                'ตั้งใจทำข้อสอบรอบนี้ ได้คะแนนสูงเกินคาดแน่นอน!',
                'ของขวัญพิเศษจากครูดรีม: ขอให้มีความสุขและประสบความสำเร็จทุกก้าว!'
            ];
        }

        resize() {
            if (!this.canvas || !this.ctx) return;
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.canvas.width = Math.floor(this.width * this.dpr);
            this.canvas.height = Math.floor(this.height * this.dpr);
            this.canvas.style.width = `${this.width}px`;
            this.canvas.style.height = `${this.height}px`;
            this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

            const cols = Math.ceil(this.width / this.groundCellWidth) + 2;
            const prevCols = this.groundSnowHeights.length;
            const nextArr = new Array(cols).fill(0);
            for (let i = 0; i < Math.min(cols, prevCols); i++) {
                nextArr[i] = this.groundSnowHeights[i];
            }
            this.groundSnowHeights = nextArr;

            this.initSnowflakes();
        }

        initSnowflakes() {
            const count = Math.min(95, Math.max(42, Math.floor((this.width * this.height) / 18500)));
            this.snowflakes = [];
            for (let i = 0; i < count; i++) {
                this.snowflakes.push(this.createFlake(true));
            }
        }

        createFlake(randomY = false) {
            const depth = Math.random();
            return {
                x: Math.random() * this.width,
                y: randomY ? Math.random() * this.height : -14 - Math.random() * 40,
                r: 1.4 + depth * 2.8,
                vx: (Math.random() - 0.5) * 0.6,
                vy: 0.75 + depth * 1.45,
                swayPhase: Math.random() * Math.PI * 2,
                swaySpeed: 0.012 + Math.random() * 0.018,
                swayAmp: 0.35 + depth * 0.65,
                alpha: 0.42 + depth * 0.52,
                depth
            };
        }

        updateMouse(clientX, clientY) {
            if (!this.mouse.active) {
                this.mouse.x = clientX;
                this.mouse.y = clientY;
                this.mouse.active = true;
                return;
            }
            this.mouse.vx = clientX - this.mouse.x;
            this.mouse.vy = clientY - this.mouse.y;
            this.mouse.x = clientX;
            this.mouse.y = clientY;
        }

        clearMouse() {
            this.mouse.active = false;
            this.mouse.vx = 0;
            this.mouse.vy = 0;
        }

        triggerBlizzard() {
            this.blizzardBoost = 1.0;
            soundEngine.playCharacterNote('blizzard');
            for (let i = 0; i < 38; i++) {
                const flake = this.createFlake(true);
                flake.vx = (Math.random() - 0.35) * 6.5;
                flake.vy = 2.8 + Math.random() * 3.8;
                this.snowflakes.push(flake);
            }
            if (this.snowflakes.length > 140) {
                this.snowflakes.splice(0, this.snowflakes.length - 140);
            }
        }

        // [FEATURE 1] ปล่อยก้อนหิมะจากจุดที่คลิก
        throwSnowball(targetX, targetY) {
            const startX = this.width * 0.5 + (Math.random() - 0.5) * 140;
            const startY = this.height - 26;
            soundEngine.playCharacterNote('snowballHit');
            this.snowballs.push({
                x: startX,
                y: startY,
                targetX,
                targetY,
                progress: 0,
                speed: 0.055,
                radius: 8
            });
        }

        // [FEATURE 2] ปล่อยกล่องของขวัญจากด้านบนหน้าจอ
        spawnFallingGift() {
            const margin = Math.max(60, this.width * 0.12);
            const x = margin + Math.random() * Math.max(80, this.width - margin * 2);
            const palettes = [
                { box: '#be123c', ribbon: '#fde047' },
                { box: '#047857', ribbon: '#fef08a' },
                { box: '#1d4ed8', ribbon: '#fde047' }
            ];
            const pal = palettes[Math.floor(Math.random() * palettes.length)];
            this.fallingGifts.push({
                x,
                y: -28,
                vy: 1.05 + Math.random() * 0.55,
                swayPhase: Math.random() * Math.PI * 2,
                size: 22,
                boxColor: pal.box,
                ribbonColor: pal.ribbon,
                life: 1
            });
        }

        // [FEATURE 2] ตรวจสอบว่าคลิกโดนกล่องของขวัญที่กำลังหล่นหรือไม่
        tryCollectGift(clientX, clientY) {
            for (let i = this.fallingGifts.length - 1; i >= 0; i--) {
                const g = this.fallingGifts[i];
                const dist = Math.hypot(clientX - g.x, clientY - g.y);
                if (dist <= g.size + 14) {
                    this.fallingGifts.splice(i, 1);
                    this.giftsCollectedCount += 1;
                    this.spawnSparkle(g.x, g.y, '#fde047', 22);
                    soundEngine.playCharacterNote('giftCatch');

                    // อัปเกรดระดับแสงของต้นคริสต์มาสมุมขวาล่างตามจำนวนของขวัญที่เก็บได้
                    const cornerTree = document.getElementById('festiveCornerTree');
                    if (cornerTree) {
                        cornerTree.classList.remove('tree-glow-lv1', 'tree-glow-lv2');
                        if (this.giftsCollectedCount >= 4) {
                            cornerTree.classList.add('tree-glow-lv2');
                        } else if (this.giftsCollectedCount >= 2) {
                            cornerTree.classList.add('tree-glow-lv1');
                        }
                    }

                    const quote = this.fortuneQuotes[(this.giftsCollectedCount - 1) % this.fortuneQuotes.length];
                    showFortuneModal(this.giftsCollectedCount, quote);
                    return true;
                }
            }
            return false;
        }

        spawnSparkle(x, y, color = '#fde047', count = 14) {
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
                const speed = 1.2 + Math.random() * 3.2;
                this.sparkles.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 0.8,
                    size: 2 + Math.random() * 3.2,
                    color,
                    alpha: 1,
                    decay: 0.02 + Math.random() * 0.02
                });
            }
        }

        accumulateGroundSnow(x, amount = 0.32) {
            if (!this.groundSnowHeights.length) return;
            const idx = Math.max(0, Math.min(this.groundSnowHeights.length - 1, Math.floor(x / this.groundCellWidth)));
            // เว้นช่วงตรงกลางเล็กน้อยไม่ให้กองหิมะบังปุ่มหรือข้อความสำคัญเกินไป แต่กองฟูตามขอบล่าง
            this.groundSnowHeights[idx] = Math.min(14, this.groundSnowHeights[idx] + amount);
            if (idx > 0) this.groundSnowHeights[idx - 1] = Math.min(14, this.groundSnowHeights[idx - 1] + amount * 0.45);
            if (idx < this.groundSnowHeights.length - 1) this.groundSnowHeights[idx + 1] = Math.min(14, this.groundSnowHeights[idx + 1] + amount * 0.45);
        }

        step() {
            if (!this.ctx || !this.width || !this.height) return;
            this.ctx.clearRect(0, 0, this.width, this.height);

            if (this.blizzardBoost > 0) {
                this.blizzardBoost = Math.max(0, this.blizzardBoost - 0.008);
            }

            // สุ่มปล่อยกล่องของขวัญทุก ~14 วินาที (สูงสุด 2 กล่องบนจอพร้อมกัน)
            this.giftSpawnTimer += 1;
            if (this.giftSpawnTimer > 840 && this.fallingGifts.length < 2) {
                this.giftSpawnTimer = 0;
                this.spawnFallingGift();
            }

            const windForce = Math.sin(Date.now() * 0.0007) * 0.25 + this.blizzardBoost * 2.4;

            // 1. อัปเดตและวาดเกล็ดหิมะ
            for (let i = 0; i < this.snowflakes.length; i++) {
                const f = this.snowflakes[i];
                f.swayPhase += f.swaySpeed;

                const swayX = Math.sin(f.swayPhase) * f.swayAmp;
                f.vx += (windForce * 0.02 - f.vx * 0.02);
                f.x += f.vx + swayX;
                f.y += f.vy * (1 + this.blizzardBoost * 1.35);

                if (this.mouse.active) {
                    const dx = f.x - this.mouse.x;
                    const dy = f.y - this.mouse.y;
                    const distSq = dx * dx + dy * dy;
                    const repulseRadius = 92;
                    if (distSq < repulseRadius * repulseRadius && distSq > 0.01) {
                        const dist = Math.sqrt(distSq);
                        const force = (repulseRadius - dist) / repulseRadius;
                        f.vx += (dx / dist) * force * 0.55 + this.mouse.vx * 0.03;
                        f.vy += (dy / dist) * force * 0.35 - 0.15;
                    }
                }

                if (f.y > this.height - 6) {
                    this.accumulateGroundSnow(f.x, 0.24);
                    this.snowflakes[i] = this.createFlake(false);
                    continue;
                }
                if (f.x > this.width + 20) f.x = -16;
                if (f.x < -20) f.x = this.width + 16;

                this.ctx.save();
                this.ctx.globalAlpha = f.alpha;
                this.ctx.fillStyle = '#ffffff';
                this.ctx.beginPath();
                this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.restore();
            }

            // 2. [FEATURE 1] วาดกองหิมะฟูสะสมบนขอบล่าง
            if (this.groundSnowHeights.length > 0) {
                this.ctx.save();
                this.ctx.beginPath();
                this.ctx.moveTo(0, this.height);
                for (let i = 0; i < this.groundSnowHeights.length; i++) {
                    const gx = i * this.groundCellWidth;
                    const gh = this.groundSnowHeights[i];
                    this.ctx.lineTo(gx, this.height - gh);
                }
                this.ctx.lineTo(this.width, this.height);
                this.ctx.closePath();
                this.ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
                this.ctx.fill();
                this.ctx.restore();
            }

            // 3. [FEATURE 1] อัปเดตและวาดก้อนหิมะที่ผู้เล่นปา
            for (let i = this.snowballs.length - 1; i >= 0; i--) {
                const sb = this.snowballs[i];
                sb.progress += sb.speed;
                const t = Math.min(1, sb.progress);
                const arcLift = Math.sin(t * Math.PI) * 75;
                const curX = sb.x + (sb.targetX - sb.x) * t;
                const curY = sb.y + (sb.targetY - sb.y) * t - arcLift;

                this.ctx.save();
                this.ctx.fillStyle = '#ffffff';
                this.ctx.shadowColor = 'rgba(125, 211, 252, 0.85)';
                this.ctx.shadowBlur = 10;
                this.ctx.beginPath();
                this.ctx.arc(curX, curY, sb.radius * (1 - t * 0.2), 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.restore();

                if (t >= 1) {
                    this.spawnSparkle(sb.targetX, sb.targetY, '#bae6fd', 16);
                    this.accumulateGroundSnow(sb.targetX, 1.4);
                    this.snowballs.splice(i, 1);
                }
            }

            // 4. [FEATURE 2] อัปเดตและวาดกล่องของขวัญที่หล่นลงมา
            for (let i = this.fallingGifts.length - 1; i >= 0; i--) {
                const g = this.fallingGifts[i];
                g.swayPhase += 0.03;
                g.x += Math.sin(g.swayPhase) * 0.9;
                g.y += g.vy;

                if (g.y > this.height + 40) {
                    this.fallingGifts.splice(i, 1);
                    continue;
                }

                this.ctx.save();
                this.ctx.translate(g.x, g.y);
                this.ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
                this.ctx.shadowBlur = 12;

                // ตัวกล่อง
                this.ctx.fillStyle = g.boxColor;
                this.ctx.beginPath();
                this.ctx.roundRect(-g.size / 2, -g.size / 2 + 4, g.size, g.size - 4, 4);
                this.ctx.fill();

                // ฝาปิด
                this.ctx.fillRect(-g.size / 2 - 2, -g.size / 2, g.size + 4, 5);

                // ริบบิ้นทอง
                this.ctx.fillStyle = g.ribbonColor;
                this.ctx.fillRect(-2.5, -g.size / 2, 5, g.size);
                this.ctx.fillRect(-g.size / 2, -2, g.size, 3.5);

                this.ctx.restore();
            }

            // 5. อัปเดตและวาดประกายดาวระยิบระยับ
            for (let i = this.sparkles.length - 1; i >= 0; i--) {
                const sp = this.sparkles[i];
                sp.x += sp.vx;
                sp.y += sp.vy;
                sp.vy += 0.06;
                sp.alpha -= sp.decay;

                if (sp.alpha <= 0) {
                    this.sparkles.splice(i, 1);
                    continue;
                }

                this.ctx.save();
                this.ctx.globalAlpha = Math.max(0, sp.alpha);
                this.ctx.fillStyle = sp.color;
                this.ctx.beginPath();
                this.ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.restore();
            }

            this.mouse.vx *= 0.82;
            this.mouse.vy *= 0.82;
        }
    }

    // [FEATURE 2] แสดงการ์ดคำทำนายเมื่อเก็บกล่องของขวัญได้
    let fortuneHideTimeout = null;
    function showFortuneModal(giftNumber, quoteText) {
        let modal = document.getElementById('festiveFortuneModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'festiveFortuneModal';
            modal.className = 'festive-fortune-modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div style="font-size:28px;margin-bottom:6px;">🎁✨</div>
            <div style="font-size:12px;font-weight:800;color:#b45309;margin-bottom:4px;">เก็บของขวัญชิ้นที่ ${giftNumber} สำเร็จ!</div>
            <div style="font-size:13.5px;font-weight:700;line-height:1.5;margin-bottom:12px;">${quoteText}</div>
            <button type="button" id="closeFestiveFortuneBtn" style="background:linear-gradient(135deg,#9f1239,#be123c);color:#fff;border:none;border-radius:9999px;padding:6px 18px;font-size:12px;font-weight:700;cursor:pointer;">รับคำอวยพร</button>
        `;
        modal.classList.add('show');

        const closeBtn = document.getElementById('closeFestiveFortuneBtn');
        if (closeBtn) {
            closeBtn.onclick = () => modal.classList.remove('show');
        }

        clearTimeout(fortuneHideTimeout);
        fortuneHideTimeout = setTimeout(() => {
            modal.classList.remove('show');
        }, 5200);
    }

    // =========================================================================
    // [FEATURE 3] ขบวนซานต้า & กวางเรนเดียร์บินผ่านขอบจอ + ป้ายแบนเนอร์ลับ
    // =========================================================================
    class SantaSleighController {
        constructor(sleighEl) {
            this.el = sleighEl;
            this.active = false;
            this.direction = 1;
            this.x = 0;
            this.y = 0;
            this.baseY = 0;
            this.speed = 2.1;
            this.phase = 0;
            this.startX = 0;
            this.endX = 0;
            this.sleighWidth = 455;
            this.cycleTimer = null;
            this.isPaused = false;
            this.bannerTexts = [
                '🎄 Merry Christmas & Happy New Year • KRUDREAM LAND ✨',
                '🎁 ขอให้สอบติดคณะในฝันทุกคนนะ! • KRUDREAM LAND 🌟',
                '❄️ สุขสันต์เทศกาลแห่งความสุขและการเรียนรู้ • KRUDREAM LAND 🎅'
            ];
            this.bannerIndex = 0;
        }

        updateBannerMessage() {
            if (!this.el) return;
            const textEl = this.el.querySelector('.santa-secret-banner-text');
            if (textEl) {
                textEl.textContent = this.bannerTexts[this.bannerIndex % this.bannerTexts.length];
                this.bannerIndex += 1;
            }
        }

        startCycle(delayMs = 1500) {
            this.stopCycle();
            this.cycleTimer = setTimeout(() => {
                this.launchPass();
            }, delayMs);
        }

        stopCycle() {
            if (this.cycleTimer) {
                clearTimeout(this.cycleTimer);
                this.cycleTimer = null;
            }
        }

        launchPass() {
            if (!this.el || this.isPaused) return;
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const isMobile = vw <= 640;
            this.sleighWidth = isMobile ? 295 : 455;
            const bannerAllowance = isMobile ? 230 : 340;

            this.updateBannerMessage();
            this.direction = Math.random() < 0.5 ? 1 : -1;
            const minTop = isMobile ? 96 : 112;
            const maxTop = Math.max(minTop + 40, Math.min(vh * 0.44, vh - 250));
            this.baseY = minTop + Math.random() * Math.max(20, maxTop - minTop);
            this.y = this.baseY;
            this.phase = Math.random() * Math.PI * 2;
            this.speed = isMobile ? (1.55 + Math.random() * 0.45) : (1.95 + Math.random() * 0.65);

            if (this.direction === 1) {
                this.startX = -(this.sleighWidth + bannerAllowance);
                this.endX = vw + 80;
                this.el.classList.remove('flying-left');
            } else {
                this.startX = vw + bannerAllowance;
                this.endX = -(this.sleighWidth + 80);
                this.el.classList.add('flying-left');
            }

            this.x = this.startX;
            this.active = true;
            this.el.style.opacity = '1';
            this.applyTransform();
        }

        applyTransform() {
            if (!this.el) return;
            const waveY = Math.sin(this.phase) * 14;
            const pitchDeg = Math.cos(this.phase) * 3.2 * this.direction;
            this.y = this.baseY + waveY;

            if (this.direction === 1) {
                this.el.style.transform = `translate3d(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px, 0) rotate(${pitchDeg.toFixed(2)}deg) scaleX(1)`;
            } else {
                this.el.style.transform = `translate3d(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px, 0) rotate(${(-pitchDeg).toFixed(2)}deg) scaleX(-1)`;
            }
        }

        step() {
            if (!this.active || !this.el || this.isPaused) return;
            this.x += this.speed * this.direction;
            this.phase += 0.032;
            this.applyTransform();

            const finished =
                (this.direction === 1 && this.x >= this.endX) ||
                (this.direction === -1 && this.x <= this.endX);

            if (finished) {
                this.active = false;
                this.el.style.opacity = '0';
                this.startCycle(4500 + Math.random() * 3500);
            }
        }
    }

    let santaController = null;
    let bubbleTimeout = null;

    function showCharacterBubble(text, alignLeft = false) {
        let bubble = document.getElementById('krudreamSpeechBubble');
        if (!bubble) {
            bubble = document.createElement('div');
            bubble.id = 'krudreamSpeechBubble';
            bubble.className = 'kd-speech-bubble';
            document.body.appendChild(bubble);
        }
        bubble.textContent = text;
        bubble.classList.toggle('left-mode', alignLeft);
        bubble.classList.add('visible');

        clearTimeout(bubbleTimeout);
        bubbleTimeout = setTimeout(() => {
            bubble.classList.remove('visible');
        }, 3200);
    }

    function bindInteractiveCharacters() {
        const kdChar = document.getElementById('festiveKrudreamCharacter');
        if (kdChar && !kdChar.dataset.bound) {
            kdChar.dataset.bound = '1';
            const lines = [
                '🎄 Merry Christmas นะเด็กๆ ตั้งใจทำข้อสอบนะ!',
                '✨ สวัสดีปีใหม่ล่วงหน้า ขอให้สอบติดคณะในฝันทุกคน!',
                '❄️ เหนื่อยพักก่อนได้นะ ครูดรีมเป็นกำลังใจให้เสมอ!'
            ];
            let idx = 0;
            kdChar.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('krudream');
                showCharacterBubble(lines[idx % lines.length], false);
                idx += 1;

                kdChar.classList.add('is-interacting');
                kdChar.animate([
                    { transform: 'translateY(0px) scale(1, 1)' },
                    { transform: 'translateY(-14px) scale(0.96, 1.05)' },
                    { transform: 'translateY(0px) scale(1.04, 0.95)' },
                    { transform: 'translateY(-5px) scale(0.99, 1.01)' },
                    { transform: 'translateY(0px) scale(1, 1)' }
                ], { duration: 680, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
                setTimeout(() => kdChar.classList.remove('is-interacting'), 700);

                if (activePhysicsEngine) {
                    const rect = kdChar.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(rect.left + rect.width * 0.5, rect.top + 24, '#fde047', 16);
                }
            });
        }

        const bearEl = document.getElementById('festivePolarBear');
        if (bearEl && !bearEl.dataset.bound) {
            bearEl.dataset.bound = '1';
            bearEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('polarBear');
                showCharacterBubble('🐻‍❄️ หมีขั้วโลกส่งกอดอุ่นๆ พร้อมหิมะฟูๆ จากขั้วโลกเหนือ!', true);
                bearEl.classList.add('is-interacting');
                bearEl.animate([
                    { transform: 'translateY(0px) rotate(0deg)' },
                    { transform: 'translateY(-11px) rotate(-6deg)' },
                    { transform: 'translateY(0px) rotate(5deg)' },
                    { transform: 'translateY(0px) rotate(0deg)' }
                ], { duration: 620, easing: 'ease-out' });
                setTimeout(() => bearEl.classList.remove('is-interacting'), 640);

                if (activePhysicsEngine) {
                    const rect = bearEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(rect.left + rect.width * 0.5, rect.top + 20, '#bae6fd', 14);
                }
            });
        }

        const snowmanEl = document.getElementById('festiveSnowman');
        if (snowmanEl && !snowmanEl.dataset.bound) {
            snowmanEl.dataset.bound = '1';
            snowmanEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('snowman');
                showCharacterBubble('⛄ วู้ว! พายุหิมะแห่งความสุขมาแล้ว!', true);
                snowmanEl.classList.add('is-interacting');
                snowmanEl.animate([
                    { transform: 'rotate(0deg) scale(1)' },
                    { transform: 'rotate(-10deg) scale(1.05)' },
                    { transform: 'rotate(10deg) scale(1.05)' },
                    { transform: 'rotate(0deg) scale(1)' }
                ], { duration: 580, easing: 'ease-in-out' });
                setTimeout(() => snowmanEl.classList.remove('is-interacting'), 600);

                if (activePhysicsEngine) {
                    activePhysicsEngine.triggerBlizzard();
                }
            });
        }

        const gingerEl = document.getElementById('festiveGingerbread');
        if (gingerEl && !gingerEl.dataset.bound) {
            gingerEl.dataset.bound = '1';
            gingerEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('gingerbread');
                showCharacterBubble('🍪 เต้นฉลองคริสต์มาสกับขนมปังขิงกันเถอะ!', false);
                gingerEl.classList.add('is-interacting');
                gingerEl.animate([
                    { transform: 'translateY(0px) rotate(0deg)' },
                    { transform: 'translateY(-13px) rotate(-14deg)' },
                    { transform: 'translateY(-6px) rotate(14deg)' },
                    { transform: 'translateY(0px) rotate(0deg)' }
                ], { duration: 620, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
                setTimeout(() => gingerEl.classList.remove('is-interacting'), 640);

                if (activePhysicsEngine) {
                    const rect = gingerEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(rect.left + rect.width * 0.5, rect.top + 16, '#fbbf24', 14);
                }
            });
        }

        // [FEATURE 6] กดที่บ้านขนมปังขิงเพื่อเปิด/ปิดประตูดูน้องแมวแอบข้างใน
        const gingerHouseEl = document.getElementById('festiveGingerHouse');
        if (gingerHouseEl && !gingerHouseEl.dataset.bound) {
            gingerHouseEl.dataset.bound = '1';
            gingerHouseEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('gingerHouse');
                const opened = gingerHouseEl.classList.toggle('door-opened');
                showCharacterBubble(
                    opened ? '🏠 เมี๊ยว! เปิดประตูบ้านขนมปังขิงแล้ว เจอน้องแมวแอบอยู่!' : '🏠 ปิดประตูบ้านขนมปังขิงแล้ว อบอุ่นสุดๆ!',
                    false
                );
                if (activePhysicsEngine) {
                    const rect = gingerHouseEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(rect.left + rect.width * 0.5, rect.top + 35, '#fde047', 12);
                }
            });
        }

        const iglooEl = document.getElementById('festiveIgloo');
        if (iglooEl && !iglooEl.dataset.bound) {
            iglooEl.dataset.bound = '1';
            iglooEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('igloo');
                const isOpen = iglooEl.classList.toggle('is-open');
                showCharacterBubble(
                    isOpen ? '🏡 เปิดไฟกระท่อมน้ำแข็งต้อนรับปีใหม่แล้ว!' : '❄️ กระท่อมน้ำแข็งขั้วโลกเหนืออบอุ่นเสมอ',
                    true
                );
                if (activePhysicsEngine) {
                    const rect = iglooEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(rect.left + rect.width * 0.5, rect.top + 30, '#fde047', 14);
                }
            });
        }

        const cornerTreeEl = document.getElementById('festiveCornerTree');
        if (cornerTreeEl && !cornerTreeEl.dataset.bound) {
            cornerTreeEl.dataset.bound = '1';
            cornerTreeEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('tree');
                showCharacterBubble('🎄 ต้นคริสต์มาสส่องแสงอวยพรให้สอบผ่านฉลุย!', false);
                cornerTreeEl.animate([
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.07)' },
                    { transform: 'scale(1)' }
                ], { duration: 450, easing: 'ease-out' });
                if (activePhysicsEngine) {
                    const rect = cornerTreeEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(rect.left + rect.width * 0.5, rect.top + 28, '#fde047', 18);
                }
            });
        }

        const sleighEl = document.getElementById('festive-santa-sleigh');
        if (sleighEl && !sleighEl.dataset.bound) {
            sleighEl.dataset.bound = '1';
            sleighEl.addEventListener('click', (e) => {
                e.stopPropagation();
                soundEngine.playCharacterNote('santa');
                showCharacterBubble('🎅 โฮ่ โฮ่ โฮ่! ซานต้าส่งพรปีใหม่ให้แล้วนะ!', false);
                if (activePhysicsEngine) {
                    const rect = sleighEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkle(
                        rect.left + rect.width * 0.5,
                        rect.top + rect.height * 0.45,
                        '#fde047',
                        22
                    );
                }
            });
        }
    }

    // [FEATURE 1 & 4] ควบคุมการปาหิมะ + เสียงเพลง + ดักจับคลิกเก็บกล่องของขวัญ
    let documentPointerHandler = null;
    function bindDocumentPointerFX() {
        if (documentPointerHandler) return;
        documentPointerHandler = (e) => {
            if (!document.documentElement.classList.contains('theme-christmas')) return;

            // ตรวจสอบว่าคลิกเก็บกล่องของขวัญที่กำลังหล่นอยู่หรือไม่
            if (activePhysicsEngine && activePhysicsEngine.tryCollectGift(e.clientX, e.clientY)) {
                return;
            }

            // หากเปิดโหมดปาหิมะ ให้ปาก้อนหิมะไปยังตำแหน่งที่คลิก
            if (isSnowballMode && activePhysicsEngine) {
                activePhysicsEngine.throwSnowball(e.clientX, e.clientY);
                return;
            }

            if (activePhysicsEngine) {
                activePhysicsEngine.spawnSparkle(e.clientX, e.clientY, '#fde047', 8);
            }
        };
        document.addEventListener('click', documentPointerHandler);
    }

    function mountChristmasStage() {
        if (document.getElementById('festive-stage-container')) return;

        const container = document.createElement('div');
        container.id = 'festive-stage-container';

        const canvas = document.createElement('canvas');
        canvas.id = 'festive-physics-canvas';
        container.appendChild(canvas);

        const fairyLights = document.createElement('div');
        fairyLights.className = 'festive-fairy-lights';
        fairyLights.innerHTML = FAIRY_LIGHTS_SVG;
        container.appendChild(fairyLights);

        // แถบปุ่มควบคุมมุมขวาบน: เสียงกล่องดนตรี + โหมดปาหิมะ
        const controlsBar = document.createElement('div');
        controlsBar.className = 'festive-controls-bar';

        const soundBtn = document.createElement('button');
        soundBtn.type = 'button';
        soundBtn.className = 'festive-pill-btn';
        soundBtn.title = 'เปิด/ปิดเสียงกล่องดนตรีเทศกาล';
        const refreshSoundBtnText = () => {
            soundBtn.innerHTML = soundEngine.enabled ? '<span>🎵</span><span>เสียง: เปิด</span>' : '<span>🔇</span><span>เสียง: ปิด</span>';
        };
        refreshSoundBtnText();
        soundBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            soundEngine.toggle();
            refreshSoundBtnText();
        });

        const snowballBtn = document.createElement('button');
        snowballBtn.type = 'button';
        snowballBtn.className = 'festive-pill-btn';
        snowballBtn.title = 'เปิด/ปิดโหมดปาหิมะเมื่อคลิกหน้าจอ';
        const refreshSnowballBtnText = () => {
            snowballBtn.innerHTML = isSnowballMode ? '<span>⛄</span><span>ปาหิมะ: เปิด</span>' : '<span>❄️</span><span>ปาหิมะ</span>';
            snowballBtn.classList.toggle('active-snowball', isSnowballMode);
        };
        refreshSnowballBtnText();
        snowballBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            isSnowballMode = !isSnowballMode;
            refreshSnowballBtnText();
            showCharacterBubble(
                isSnowballMode ? '⛄ เปิดโหมดปาหิมะแล้ว! คลิกตรงไหนก็ได้เพื่อปาหิมะ!' : '❄️ ปิดโหมดปาหิมะแล้ว',
                false
            );
        });

        controlsBar.appendChild(soundBtn);
        controlsBar.appendChild(snowballBtn);
        container.appendChild(controlsBar);

        const sleigh = document.createElement('div');
        sleigh.id = 'festive-santa-sleigh';
        sleigh.title = 'คลิกที่ซานต้าเพื่อรับประกายพรปีใหม่!';
        sleigh.innerHTML = `
            <div class="santa-secret-banner">
                <div class="santa-secret-banner-flag">
                    <span class="santa-secret-banner-text">🎄 Merry Christmas & Happy New Year • KRUDREAM LAND ✨</span>
                </div>
                <div class="santa-secret-banner-rope"></div>
            </div>
            ${ARTISTIC_SANTA_SLEIGH_SVG}
        `;
        container.appendChild(sleigh);

        const leftVillage = document.createElement('div');
        leftVillage.className = 'north-pole-left-village';
        leftVillage.innerHTML = NORTH_POLE_VILLAGE_SVG;
        container.appendChild(leftVillage);

        const rightCorner = document.createElement('div');
        rightCorner.className = 'krudream-right-corner';
        rightCorner.innerHTML = KRUDREAM_AND_VILLAGE_RIGHT_SVG;
        container.appendChild(rightCorner);

        document.body.appendChild(container);

        activePhysicsEngine = new FestivePhysicsEngine(canvas);
        activePhysicsEngine.resize();

        santaController = new SantaSleighController(sleigh);
        santaController.startCycle(1200);

        bindInteractiveCharacters();
        bindDocumentPointerFX();

        resizeHandler = () => {
            if (activePhysicsEngine) activePhysicsEngine.resize();
        };
        window.addEventListener('resize', resizeHandler);

        const onMouseMove = (e) => {
            if (activePhysicsEngine) activePhysicsEngine.updateMouse(e.clientX, e.clientY);
        };
        const onMouseLeave = () => {
            if (activePhysicsEngine) activePhysicsEngine.clearMouse();
        };
        const onTouchMove = (e) => {
            if (activePhysicsEngine && e.touches && e.touches[0]) {
                activePhysicsEngine.updateMouse(e.touches[0].clientX, e.touches[0].clientY);
            }
        };
        const onTouchEnd = () => {
            if (activePhysicsEngine) activePhysicsEngine.clearMouse();
        };

        window.addEventListener('mousemove', onMouseMove, { passive: true });
        window.addEventListener('mouseleave', onMouseLeave, { passive: true });
        window.addEventListener('touchmove', onTouchMove, { passive: true });
        window.addEventListener('touchend', onTouchEnd, { passive: true });

        const onVisibilityChange = () => {
            if (!santaController) return;
            if (document.hidden) {
                santaController.isPaused = true;
                santaController.active = false;
                if (santaController.el) santaController.el.style.opacity = '0';
                santaController.stopCycle();
            } else {
                santaController.isPaused = false;
                santaController.startCycle(1800);
            }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        const renderLoop = () => {
            if (activePhysicsEngine) activePhysicsEngine.step();
            if (santaController) santaController.step();
            mainAnimationFrameId = requestAnimationFrame(renderLoop);
        };
        mainAnimationFrameId = requestAnimationFrame(renderLoop);

        container._cleanup = () => {
            if (mainAnimationFrameId) {
                cancelAnimationFrame(mainAnimationFrameId);
                mainAnimationFrameId = null;
            }
            if (santaController) {
                santaController.stopCycle();
                santaController = null;
            }
            activePhysicsEngine = null;
            if (resizeHandler) {
                window.removeEventListener('resize', resizeHandler);
                resizeHandler = null;
            }
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseleave', onMouseLeave);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onTouchEnd);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }

    function unmountChristmasStage() {
        const container = document.getElementById('festive-stage-container');
        if (container) {
            if (typeof container._cleanup === 'function') {
                container._cleanup();
            }
            container.remove();
        }
        const bubble = document.getElementById('krudreamSpeechBubble');
        if (bubble) bubble.remove();
        const fortuneModal = document.getElementById('festiveFortuneModal');
        if (fortuneModal) fortuneModal.remove();
    }

    function applyGlobalTheme(themeMode) {
        const normalized = themeMode === 'christmas' ? 'christmas' : 'default';
        localStorage.setItem(THEME_CACHE_KEY, normalized);

        if (normalized === 'christmas') {
            document.documentElement.classList.add('theme-christmas');
            if (document.body) {
                mountChristmasStage();
            } else {
                window.addEventListener('DOMContentLoaded', mountChristmasStage, { once: true });
            }
        } else {
            document.documentElement.classList.remove('theme-christmas');
            unmountChristmasStage();
        }

        window.dispatchEvent(new CustomEvent('krudream:themeChanged', { detail: { theme: normalized } }));
    }

    const cachedTheme = localStorage.getItem(THEME_CACHE_KEY) || 'default';
    applyGlobalTheme(cachedTheme);

    function createThemeSupabaseClient() {
        if (window.mySupabase && typeof window.mySupabase.channel === 'function') {
            return window.mySupabase;
        }
        if (window.supabase && typeof window.supabase.createClient === 'function') {
            return window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        }
        return null;
    }

    async function syncThemeFromDatabase() {
        try {
            const client = createThemeSupabaseClient();
            if (!client) return;

            const { data, error } = await client
                .from('system_settings')
                .select('setting_value')
                .eq('setting_key', 'active_theme')
                .maybeSingle();

            if (!error && data && data.setting_value) {
                applyGlobalTheme(data.setting_value);
            }
        } catch (err) {
            // ข้ามกรณีตารางยังไม่ถูกสร้างหรือเครือข่ายขัดข้อง
        }
    }

    function subscribeThemeRealtime() {
        try {
            const client = createThemeSupabaseClient();
            if (!client || typeof client.channel !== 'function') return;

            client
                .channel('global-theme-sync')
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'system_settings',
                        filter: 'setting_key=eq.active_theme'
                    },
                    (payload) => {
                        const nextTheme = payload?.new?.setting_value;
                        if (nextTheme) {
                            applyGlobalTheme(nextTheme);
                        }
                    }
                )
                .subscribe();
        } catch (err) {
            // ข้ามหาก Realtime ยังไม่เปิดใช้งานบนตารางนี้
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            syncThemeFromDatabase();
            subscribeThemeRealtime();
        });
    } else {
        syncThemeFromDatabase();
        subscribeThemeRealtime();
    }

    window.GlobalThemeManager = {
        applyTheme: applyGlobalTheme,
        syncFromDatabase: syncThemeFromDatabase,
        getCurrentTheme: () => localStorage.getItem(THEME_CACHE_KEY) || 'default',
        toggleSound: () => soundEngine.toggle(),
        toggleSnowballMode: () => {
            isSnowballMode = !isSnowballMode;
            return isSnowballMode;
        },
        spawnSparkle: (x, y, color = '#fde047') => {
            if (activePhysicsEngine) activePhysicsEngine.spawnSparkle(x, y, color, 14);
        },
        showToastGreeting: (msg) => showCharacterBubble(`✨ ${msg}`, false)
    };
})();
