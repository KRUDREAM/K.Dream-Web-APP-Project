// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (3D Storybook Art Edition + Multi-Action Interactive)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';

    let mainAnimationFrameId = null;
    let resizeHandler = null;
    let activePhysicsEngine = null;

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

        /* =========================================================
           ZONE A: หมู่บ้านขั้วโลกมุมซ้ายล่าง (วางแนบสนิทกับพื้นหิมะ bottom: 0)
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
        .igloo-smoke-1 { animation: smokeRise 3.2s ease-out infinite; }
        .igloo-smoke-2 { animation: smokeRise 3.2s ease-out 1.1s infinite; }
        .igloo-smoke-3 { animation: smokeRise 3.2s ease-out 2.2s infinite; }
        @keyframes smokeRise {
            0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
            30% { opacity: 0.8; }
            100% { opacity: 0; transform: translate(12px, -28px) scale(1.5); }
        }

        /* หมีขั้วโลก (แนบพื้น + กดกระโดดได้ซ้ำไม่จำกัดรอบ) */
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

        /* ตุ๊กตาหิมะ (แนบพื้น + กดโต้ตอบได้) */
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

        /* ต้นคริสต์มาส 3D มุมขวาล่าง (คลิกเขย่าโปรยดาวได้) */
        .corner-tree-group {
            pointer-events: auto;
            cursor: pointer;
            transform-origin: 64px 196px;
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

        /* ตัวครูดรีม (ยืนติดพื้นหิมะ + คลิกซ้ำได้ทุกครั้งด้วย Web Animations API) */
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

        /* ชิ้นส่วนเคลื่อนไหวแยกของครูดรีม */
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

        /* กล่องคำพูดทักทายของตัวละคร */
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

        /* มนุษย์ขนมปังขิง (ยืนบนพื้นหิมะ + คลิกซ้ำได้ทุกครั้ง) */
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
           ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้า (คลิกโปรยของขวัญได้!)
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
        html.theme-christmas .exam-card-hover:hover {
            border-color: #9f1239 !important;
            box-shadow: 0 15px 35px -10px rgba(127, 29, 29, 0.28) !important;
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
                <path d="M80 90 C80 69, 106 69, 106 90 Z" fill="url(#iglooWarmDoor)"/>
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

            <!-- ================= 2. บ้านขนมปังขิง (GINGERBREAD HOUSE) ================= -->
            <g transform="translate(116, 108)">
                <ellipse cx="46" cy="88" rx="44" ry="5.5" fill="rgba(14, 116, 144, 0.22)"/>

                <rect x="64" y="10" width="11" height="18" rx="2" fill="#991b1b" stroke="#ffffff" stroke-width="1.2"/>
                <path d="M62 10 Q69 5 77 10" stroke="#ffffff" stroke-width="4" stroke-linecap="round" fill="none"/>

                <rect x="12" y="38" width="68" height="48" rx="4" fill="url(#gingerWall3D)" stroke="#78350f" stroke-width="1.2"/>
                <path d="M10 85 Q22 81 34 85 Q46 81 58 85 Q70 81 82 85" stroke="#ffffff" stroke-width="4" stroke-linecap="round" fill="none"/>

                <path d="M37 86 L37 62 C37 52, 55 52, 55 62 L55 86 Z" fill="#fef08a" stroke="#ffffff" stroke-width="2.5"/>
                <circle cx="50" cy="72" r="2" fill="#dc2626"/>

                <circle cx="24" cy="62" r="6.5" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
                <line x1="24" y1="55.5" x2="24" y2="68.5" stroke="#ffffff" stroke-width="1.4"/>
                <line x1="17.5" y1="62" x2="30.5" y2="62" stroke="#ffffff" stroke-width="1.4"/>

                <circle cx="68" cy="62" r="6.5" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
                <line x1="68" y1="55.5" x2="68" y2="68.5" stroke="#ffffff" stroke-width="1.4"/>
                <line x1="61.5" y1="62" x2="74.5" y2="62" stroke="#ffffff" stroke-width="1.4"/>

                <polygon points="46,12 4,42 88,42" fill="url(#gingerRoof3D)"/>
                <path d="M4 42 L46 12 L88 42" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M10 43 Q14 50 18 43 Q24 51 30 43 Q38 49 46 43 Q54 51 62 43 Q70 49 76 43 Q81 50 85 43" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none"/>
                <circle cx="46" cy="26" r="4.5" fill="#10b981" stroke="#ffffff" stroke-width="1.5"/>
                <circle cx="33" cy="34" r="3" fill="#fbbf24"/>
                <circle cx="59" cy="34" r="3" fill="#f43f5e"/>
            </g>

            <!-- ================= 3. GINGERBREAD MAN 3D ================= -->
            <g class="gingerbread-group" id="festiveGingerbread">
                <ellipse cx="244" cy="196" rx="19" ry="4.5" fill="rgba(14, 116, 144, 0.24)"/>
                <path d="M236 171 L229 191 C228 195, 234 197, 236 193 L242 175" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="1"/>
                <path d="M252 171 L259 191 C260 195, 254 197, 252 193 L246 175" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="1"/>
                <path d="M230 151 L215 141 C212 139, 210 145, 214 147 L229 158" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="1"/>
                <path d="M258 151 L273 140 C276 138, 278 144, 274 146 L259 158" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="1"/>
                <rect x="230" y="144" width="28" height="31" rx="12" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="1"/>
                <path d="M217 142 Q219 146 216 148" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <path d="M271 141 Q269 145 272 147" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <path d="M230 187 Q234 185 236 188" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <path d="M252 188 Q254 185 258 187" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <polygon points="244,146 238,143 238,149" fill="#dc2626"/>
                <polygon points="244,146 250,143 250,149" fill="#dc2626"/>
                <circle cx="244" cy="146" r="1.8" fill="#fbbf24"/>
                <circle cx="244" cy="155" r="2.4" fill="#ef4444"/>
                <circle cx="244" cy="164" r="2.4" fill="#10b981"/>
                <circle cx="244" cy="130" r="15.5" fill="url(#gingerCookie3D)" stroke="#78350f" stroke-width="1"/>
                <path d="M232 122 Q236 126 240 122 Q244 126 248 122 Q252 126 256 122" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
                <circle cx="239" cy="129" r="2.1" fill="#ffffff"/>
                <circle cx="239" cy="129" r="1.1" fill="#0f172a"/>
                <circle cx="249" cy="129" r="2.1" fill="#ffffff"/>
                <circle cx="249" cy="129" r="1.1" fill="#0f172a"/>
                <circle cx="235" cy="133" r="2.2" fill="#fb7185" opacity="0.75"/>
                <circle cx="253" cy="133" r="2.2" fill="#fb7185" opacity="0.75"/>
                <path d="M239 135 Q244 140 249 135" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
            </g>

            <!-- ================= 4. ครูดรีม ART 3D เต็มตัว ================= -->
            <g class="krudream-character-root" id="festiveKruDream">
                <ellipse cx="326" cy="197" rx="30" ry="6" fill="rgba(14, 116, 144, 0.25)"/>

                <rect x="312" y="164" width="10" height="24" rx="4.5" fill="url(#kdFace3D)"/>
                <rect x="331" y="164" width="10" height="24" rx="4.5" fill="url(#kdFace3D)"/>
                <path d="M306 184 L323 184 L323 195 C323 197.5, 304 197.5, 304 193 C304 189, 306 186, 306 184 Z" fill="#9f1239"/>
                <rect x="309" y="180" width="14" height="4.5" rx="2.2" fill="#ffffff"/>
                <path d="M330 184 L347 184 C347 186, 349 189, 349 193 C349 197.5, 330 197.5, 330 195 Z" fill="#9f1239"/>
                <rect x="330" y="180" width="14" height="4.5" rx="2.2" fill="#ffffff"/>

                <g class="kd-waving-arm">
                    <path d="M308 114 L288 91 L297 85 L312 109 Z" fill="url(#kdCoat3D)" stroke="#cbd5e1" stroke-width="0.9"/>
                    <circle cx="291" cy="86" r="5.5" fill="url(#kdFace3D)"/>
                    <path d="M288 82 L286 76 M291 81 L291 75 M294 82 L295 76" stroke="#fed7aa" stroke-width="2.1" stroke-linecap="round"/>
                </g>

                <path d="M344 114 L359 137 L350 142 L340 120 Z" fill="url(#kdCoat3D)" stroke="#cbd5e1" stroke-width="0.9"/>
                <circle cx="355" cy="141" r="5" fill="url(#kdFace3D)"/>

                <path d="M308 148 L344 148 L351 168 L301 168 Z" fill="#1e3a8a"/>
                <path d="M312 106 L340 106 L342 149 L310 149 Z" fill="url(#kdInnerTeal3D)"/>
                <path d="M306 106 L320 106 L319 164 L300 164 Z" fill="url(#kdCoat3D)" stroke="#cbd5e1" stroke-width="0.9"/>
                <path d="M332 106 L346 106 L352 164 L333 164 Z" fill="url(#kdCoat3D)" stroke="#cbd5e1" stroke-width="0.9"/>
                <polygon points="314,106 322,122 311,119" fill="#e2e8f0"/>
                <polygon points="338,106 330,122 341,119" fill="#e2e8f0"/>
                <circle cx="338" cy="126" r="2.8" fill="#be123c"/>
                <circle cx="338" cy="126" r="1.1" fill="#fde047"/>

                <g class="kd-head-group">
                    <g class="kd-ponytail-hair">
                        <path d="M347 54 C374 49, 386 83, 370 112 C363 123, 349 123, 345 113 C356 105, 359 83, 346 67 Z" fill="url(#kdHair3D)"/>
                        <path d="M360 60 C372 72, 372 94, 363 107" stroke="#9a5b34" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.7"/>
                        <ellipse cx="348" cy="57" rx="4.5" ry="7" transform="rotate(-20 348 57)" fill="#be123c" stroke="#fbbf24" stroke-width="1.1"/>
                    </g>

                    <path d="M300 68 C300 43, 352 43, 352 68 C352 93, 339 104, 326 104 C313 104, 300 93, 300 68 Z" fill="url(#kdFace3D)"/>

                    <path d="M298 70 C296 41, 354 41, 354 70 C351 61, 347 56, 343 61 L339 55 L335 62 L330 55 L326 62 L322 55 L317 62 L313 55 L309 61 C305 56, 301 61, 298 70 Z" fill="url(#kdHair3D)"/>
                    <path d="M308 49 Q326 43 344 49" stroke="#9a5b34" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.65"/>
                    <path d="M299 66 C297 79, 300 88, 305 91 C302 82, 302 73, 303 67 Z" fill="url(#kdHair3D)"/>
                    <path d="M353 66 C355 79, 352 88, 347 91 C350 82, 350 73, 349 67 Z" fill="url(#kdHair3D)"/>

                    <path d="M308 66 Q314 62.5 320 66" stroke="#3e1c0a" stroke-width="2.3" stroke-linecap="round" fill="none"/>
                    <path d="M332 66 Q338 62.5 344 66" stroke="#3e1c0a" stroke-width="2.3" stroke-linecap="round" fill="none"/>

                    <ellipse cx="314" cy="76" rx="5.2" ry="6" fill="#271005"/>
                    <ellipse cx="314" cy="77.5" rx="3.8" ry="3.5" fill="#78350f"/>
                    <circle cx="314" cy="76" r="2.4" fill="#1c0a02"/>
                    <circle cx="312.2" cy="73.5" r="2.1" fill="#ffffff"/>
                    <circle cx="316.2" cy="78.2" r="1" fill="#ffffff"/>
                    <path d="M308.5 72.5 L306 70" stroke="#271005" stroke-width="1.6" stroke-linecap="round"/>

                    <path d="M332 76 Q338 70.5 344 76" stroke="#271005" stroke-width="2.6" stroke-linecap="round" fill="none"/>
                    <path d="M344 76 L347 73.5" stroke="#271005" stroke-width="1.6" stroke-linecap="round"/>

                    <ellipse cx="307" cy="84" rx="4.8" ry="2.8" fill="#fb7185" opacity="0.55"/>
                    <ellipse cx="345" cy="84" rx="4.8" ry="2.8" fill="#fb7185" opacity="0.55"/>
                    <path d="M320 88 Q326 93 332 88" stroke="#be123c" stroke-width="2.2" stroke-linecap="round" fill="none"/>

                    <g transform="translate(304, 24) rotate(-14)">
                        <path d="M6 24 C8 7, 28 5, 34 22 C24 19, 7 17, -4 25 C0 27, 4 25, 6 24 Z" fill="#be123c"/>
                        <rect x="4" y="21" width="30" height="6" rx="3" fill="#ffffff"/>
                        <circle class="kd-santa-pom" cx="-5" cy="25.5" r="4.5" fill="#ffffff"/>
                    </g>
                </g>
            </g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG 4: สายไฟประดับด้านบน (Fairy Lights)
    // =========================================================================
    const FAIRY_LIGHTS_SVG = `
        <svg viewBox="0 0 1200 32" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,2 Q150,22 300,4 Q450,22 600,4 Q750,22 900,4 Q1050,22 1200,2" stroke="#1e293b" stroke-width="1.5" fill="none" opacity="0.55"/>
            <g class="bulb-glow-gold"><rect x="90" y="9" width="4" height="4" fill="#334155"/><ellipse cx="92" cy="17" rx="3" ry="5" fill="#fbbf24"/></g>
            <g class="bulb-glow-crimson"><rect x="180" y="12" width="4" height="4" fill="#334155"/><ellipse cx="182" cy="20" rx="3" ry="5" fill="#be123c"/></g>
            <g class="bulb-glow-emerald"><rect x="270" y="7" width="4" height="4" fill="#334155"/><ellipse cx="272" cy="15" rx="3" ry="5" fill="#059669"/></g>
            <g class="bulb-glow-ice"><rect x="390" y="9" width="4" height="4" fill="#334155"/><ellipse cx="392" cy="17" rx="3" ry="5" fill="#38bdf8"/></g>
            <g class="bulb-glow-gold"><rect x="480" y="12" width="4" height="4" fill="#334155"/><ellipse cx="482" cy="20" rx="3" ry="5" fill="#fbbf24"/></g>
            <g class="bulb-glow-crimson"><rect x="570" y="7" width="4" height="4" fill="#334155"/><ellipse cx="572" cy="15" rx="3" ry="5" fill="#be123c"/></g>
            <g class="bulb-glow-emerald"><rect x="690" y="9" width="4" height="4" fill="#334155"/><ellipse cx="692" cy="17" rx="3" ry="5" fill="#059669"/></g>
            <g class="bulb-glow-ice"><rect x="780" y="12" width="4" height="4" fill="#334155"/><ellipse cx="782" cy="20" rx="3" ry="5" fill="#38bdf8"/></g>
            <g class="bulb-glow-gold"><rect x="870" y="7" width="4" height="4" fill="#334155"/><ellipse cx="872" cy="15" rx="3" ry="5" fill="#fbbf24"/></g>
            <g class="bulb-glow-crimson"><rect x="990" y="9" width="4" height="4" fill="#334155"/><ellipse cx="992" cy="17" rx="3" ry="5" fill="#be123c"/></g>
            <g class="bulb-glow-emerald"><rect x="1080" y="12" width="4" height="4" fill="#334155"/><ellipse cx="1082" cy="20" rx="3" ry="5" fill="#059669"/></g>
        </svg>
    `;

    // =========================================================================
    // HTML5 CANVAS + TRAJECTORY PHYSICS ENGINE
    // =========================================================================
    function startFestivePhysicsEngine(canvas, sleighEl) {
        const ctx = canvas.getContext('2d');
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const colStep = 4;
        let numCols = Math.ceil(width / colStep) + 2;
        let snowPile = new Float32Array(numCols);
        for (let i = 0; i < numCols; i++) {
            snowPile[i] = 14 + Math.sin(i * 0.06) * 3.5 + Math.cos(i * 0.025) * 2.5;
        }
        const maxPileHeight = 32;

        resizeHandler = () => {
            const oldPile = snowPile;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
            const nextCols = Math.ceil(width / colStep) + 2;
            const nextPile = new Float32Array(nextCols);
            for (let i = 0; i < nextCols; i++) {
                nextPile[i] = oldPile[i] !== undefined ? oldPile[i] : 14;
            }
            numCols = nextCols;
            snowPile = nextPile;
        };
        window.addEventListener('resize', resizeHandler);

        const flakeCount = width < 640 ? 26 : 48;
        const flakes = [];

        function createFlake(startTop = false) {
            return {
                x: Math.random() * width,
                y: startTop ? -10 - Math.random() * 50 : Math.random() * height,
                radius: Math.random() * 2.1 + 1.2,
                speedY: Math.random() * 0.72 + 0.38,
                driftX: (Math.random() - 0.5) * 0.45,
                swingAngle: Math.random() * Math.PI * 2,
                swingSpeed: Math.random() * 0.02 + 0.008,
                opacity: Math.random() * 0.5 + 0.3,
                isCrystal: Math.random() > 0.78
            };
        }
        for (let i = 0; i < flakeCount; i++) flakes.push(createFlake(false));

        const giftPalettes = [
            { box: '#991b1b', ribbon: '#fde047' },
            { box: '#065f46', ribbon: '#fbbf24' },
            { box: '#b45309', ribbon: '#ffffff' },
            { box: '#1e3a8a', ribbon: '#fde047' }
        ];
        const fallingGifts = [];
        const burstParticles = [];

        function spawnGiftBox(x, y, customVx = null) {
            const palette = giftPalettes[Math.floor(Math.random() * giftPalettes.length)];
            fallingGifts.push({
                x: x,
                y: y,
                vx: customVx !== null ? customVx : (Math.random() - 0.3) * 1.4,
                vy: 0.6,
                gravity: 0.14,
                size: width < 640 ? 15 : 21,
                angle: (Math.random() - 0.5) * 0.4,
                vAngle: (Math.random() - 0.5) * 0.05,
                bounceCount: 0,
                maxBounces: 3,
                life: 1.0,
                settled: false,
                palette: palette
            });
        }

        function spawnSparkleBurst(cx, cy, color = '#fbbf24') {
            for (let i = 0; i < 18; i++) {
                const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.3;
                const speed = 1.8 + Math.random() * 3.0;
                burstParticles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 1.3,
                    size: 2.5 + Math.random() * 2.6,
                    life: 1.0,
                    color: i % 2 === 0 ? color : '#ffffff'
                });
            }
        }

        function drawGiftBox(g) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, g.life);
            ctx.translate(g.x, g.y);
            ctx.rotate(g.angle);

            const s = g.size;
            const half = s / 2;

            ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
            ctx.shadowBlur = 6;
            ctx.shadowOffsetY = 3;

            ctx.fillStyle = g.palette.box;
            ctx.beginPath();
            ctx.roundRect(-half, -half, s, s, 3);
            ctx.fill();
            ctx.fillRect(-half - 1.5, -half - 2, s + 3, 4.5);

            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;

            ctx.fillStyle = g.palette.ribbon;
            ctx.fillRect(-2, -half - 2, 4, s + 2);
            ctx.fillRect(-half, -2, s, 3.5);

            ctx.beginPath();
            ctx.ellipse(-3.5, -half - 4, 4, 2.2, -0.4, 0, Math.PI * 2);
            ctx.ellipse(3.5, -half - 4, 4, 2.2, 0.4, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }

        let flightState = {
            active: false,
            cooldownTimer: 45,
            progress: 0,
            duration: 950,
            startY: 120,
            endY: 160,
            waveAmp: 35,
            waveFreq: 2.5,
            giftsDroppedInRun: 0,
            nextDropProgress: 0.3,
            currentX: -500,
            currentY: 120
        };

        function launchNewSleighFlight() {
            const minSafeY = 78;
            const maxSafeY = Math.max(210, height * 0.56);

            const pattern = Math.floor(Math.random() * 3);
            if (pattern === 0) {
                flightState.startY = minSafeY + Math.random() * 55;
                flightState.endY = maxSafeY * (0.75 + Math.random() * 0.25);
                flightState.waveAmp = 42;
                flightState.waveFreq = 2.2;
            } else if (pattern === 1) {
                flightState.startY = maxSafeY * (0.8 + Math.random() * 0.2);
                flightState.endY = minSafeY + Math.random() * 65;
                flightState.waveAmp = 34;
                flightState.waveFreq = 2.0;
            } else {
                const midY = (minSafeY + maxSafeY) * 0.5;
                flightState.startY = midY + (Math.random() - 0.5) * 75;
                flightState.endY = midY + (Math.random() - 0.5) * 75;
                flightState.waveAmp = 50;
                flightState.waveFreq = 3.0;
            }

            flightState.active = true;
            flightState.progress = 0;
            flightState.duration = width < 640 ? 720 : 980;
            flightState.giftsDroppedInRun = 0;
            flightState.nextDropProgress = 0.22 + Math.random() * 0.2;
            sleighEl.style.opacity = '1';
        }

        function updateSleighFlight() {
            if (!flightState.active) {
                flightState.cooldownTimer--;
                if (flightState.cooldownTimer <= 0) launchNewSleighFlight();
                return;
            }

            flightState.progress += 1 / flightState.duration;
            const t = flightState.progress;

            if (t >= 1) {
                flightState.active = false;
                sleighEl.style.opacity = '0';
                flightState.cooldownTimer = 320 + Math.floor(Math.random() * 200);
                return;
            }

            const sleighWidth = width < 640 ? 295 : 455;
            const startX = -sleighWidth - 40;
            const endX = width + 60;

            const currentX = startX + (endX - startX) * t;
            const linearY = flightState.startY + (flightState.endY - flightState.startY) * t;
            const waveY = Math.sin(t * Math.PI * flightState.waveFreq) * flightState.waveAmp;
            const currentY = linearY + waveY;

            flightState.currentX = currentX;
            flightState.currentY = currentY;

            const dySlope = (flightState.endY - flightState.startY) +
                Math.cos(t * Math.PI * flightState.waveFreq) * flightState.waveAmp * Math.PI * flightState.waveFreq;
            const dxSlope = (endX - startX);
            const pitchRad = Math.atan2(dySlope, dxSlope);
            const pitchDeg = Math.max(-18, Math.min(18, (pitchRad * 180) / Math.PI));

            sleighEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(${pitchDeg}deg)`;

            if (
                flightState.giftsDroppedInRun < 2 &&
                t >= flightState.nextDropProgress &&
                currentX > 90 &&
                currentX < width - 130
            ) {
                const dropX = currentX + sleighWidth * 0.24;
                const dropY = currentY + (width < 640 ? 48 : 74);
                spawnGiftBox(dropX, dropY);
                flightState.giftsDroppedInRun++;
                flightState.nextDropProgress = t + 0.26 + Math.random() * 0.18;
            }
        }

        function triggerSantaClickGiftShower(e) {
            if (!flightState.active) return;
            const sleighWidth = width < 640 ? 295 : 455;
            const baseX = flightState.currentX + sleighWidth * 0.25;
            const baseY = flightState.currentY + (width < 640 ? 46 : 70);

            spawnGiftBox(baseX - 18, baseY, -1.6);
            spawnGiftBox(baseX, baseY + 4, 0.2);
            spawnGiftBox(baseX + 18, baseY, 1.8);

            const burstX = e ? e.clientX : baseX;
            const burstY = e ? e.clientY : baseY;
            spawnSparkleBurst(burstX, burstY, '#fde047');
        }

        function drawCrystalFlake(x, y, r, alpha) {
            ctx.save();
            ctx.translate(x, y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = 1;
            const arm = r * 1.6;
            ctx.beginPath();
            ctx.moveTo(-arm, 0);
            ctx.lineTo(arm, 0);
            ctx.moveTo(0, -arm);
            ctx.lineTo(0, arm);
            ctx.moveTo(-arm * 0.7, -arm * 0.7);
            ctx.lineTo(arm * 0.7, arm * 0.7);
            ctx.moveTo(arm * 0.7, -arm * 0.7);
            ctx.lineTo(-arm * 0.7, arm * 0.7);
            ctx.stroke();
            ctx.restore();
        }

        function animate() {
            ctx.clearRect(0, 0, width, height);

            updateSleighFlight();

            for (let i = 0; i < flakes.length; i++) {
                const f = flakes[i];
                f.swingAngle += f.swingSpeed;
                f.x += Math.sin(f.swingAngle) * 0.5 + f.driftX;
                f.y += f.speedY;

                if (f.x > width + 10) f.x = -10;
                if (f.x < -10) f.x = width + 10;

                const colIdx = Math.max(0, Math.min(numCols - 1, Math.floor(f.x / colStep)));
                const groundY = height - snowPile[colIdx];

                if (f.y >= groundY) {
                    if (snowPile[colIdx] < maxPileHeight) {
                        const deposit = f.radius * 0.14;
                        snowPile[colIdx] += deposit;
                        if (colIdx > 0) snowPile[colIdx - 1] += deposit * 0.5;
                        if (colIdx < numCols - 1) snowPile[colIdx + 1] += deposit * 0.5;
                    }
                    Object.assign(f, createFlake(true));
                    continue;
                }

                if (f.isCrystal) {
                    drawCrystalFlake(f.x, f.y, f.radius, f.opacity);
                } else {
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
                    ctx.fill();
                }
            }

            for (let i = 1; i < numCols - 1; i++) {
                snowPile[i] = (snowPile[i - 1] + snowPile[i] * 2 + snowPile[i + 1]) / 4;
                if (snowPile[i] > maxPileHeight) snowPile[i] -= 0.015;
            }

            for (let i = fallingGifts.length - 1; i >= 0; i--) {
                const g = fallingGifts[i];
                const colIdx = Math.max(0, Math.min(numCols - 1, Math.floor(g.x / colStep)));
                const groundY = height - snowPile[colIdx] - g.size * 0.35;

                if (!g.settled) {
                    g.vy += g.gravity;
                    g.x += g.vx;
                    g.y += g.vy;
                    g.angle += g.vAngle;

                    if (g.y >= groundY) {
                        g.y = groundY;
                        if (g.bounceCount < g.maxBounces) {
                            g.vy = -g.vy * 0.48;
                            g.vx *= 0.65;
                            g.vAngle = (Math.random() - 0.5) * 0.08;
                            g.bounceCount++;
                            snowPile[colIdx] = Math.max(8, snowPile[colIdx] - 2.5);
                        } else {
                            g.settled = true;
                            g.angle = (Math.random() - 0.5) * 0.25;
                        }
                    }
                } else {
                    g.life -= 0.004;
                }

                drawGiftBox(g);
                if (g.life <= 0) fallingGifts.splice(i, 1);
            }

            for (let i = burstParticles.length - 1; i >= 0; i--) {
                const p = burstParticles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.08;
                p.life -= 0.025;
                if (p.life <= 0) {
                    burstParticles.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(0, height);
            for (let i = 0; i < numCols; i++) {
                ctx.lineTo(i * colStep, height - snowPile[i]);
            }
            ctx.lineTo(width, height);
            ctx.closePath();

            const pileGradient = ctx.createLinearGradient(0, height - maxPileHeight, 0, height);
            pileGradient.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            pileGradient.addColorStop(0.6, 'rgba(241, 245, 249, 0.94)');
            pileGradient.addColorStop(1, 'rgba(224, 242, 254, 0.98)');

            ctx.shadowColor = 'rgba(14, 165, 233, 0.22)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = -2;
            ctx.fillStyle = pileGradient;
            ctx.fill();
            ctx.restore();

            mainAnimationFrameId = requestAnimationFrame(animate);
        }

        animate();

        return { spawnSparkleBurst, triggerSantaClickGiftShower };
    }

    // =========================================================================
    // HELPER: เล่นแอนิเมชันแบบไม่ติดขัด (Repeatable Web Animations API)
    // =========================================================================
    const activeElementAnimations = new WeakMap();
    function playRepeatableCharacterAction(el, keyframes, duration = 680, easing = 'cubic-bezier(0.34, 1.56, 0.64, 1)') {
        if (!el || typeof el.animate !== 'function') return;
        const prevAnim = activeElementAnimations.get(el);
        if (prevAnim) {
            prevAnim.cancel();
        }
        el.classList.add('is-interacting');
        const anim = el.animate(keyframes, { duration, easing, fill: 'none' });
        activeElementAnimations.set(el, anim);
        anim.onfinish = () => {
            if (activeElementAnimations.get(el) === anim) {
                el.classList.remove('is-interacting');
            }
        };
        anim.oncancel = () => {
            el.classList.remove('is-interacting');
        };
    }

    function createFestiveStage() {
        if (document.getElementById('festive-stage-container')) return;

        const container = document.createElement('div');
        container.id = 'festive-stage-container';

        const canvas = document.createElement('canvas');
        canvas.id = 'festive-physics-canvas';
        const isSnowEnabled = localStorage.getItem('krudream_snow_enabled') !== 'false';
        canvas.style.opacity = isSnowEnabled ? '1' : '0';
        container.appendChild(canvas);

        const fairyLights = document.createElement('div');
        fairyLights.className = 'festive-fairy-lights';
        fairyLights.innerHTML = FAIRY_LIGHTS_SVG;
        container.appendChild(fairyLights);

        const leftVillage = document.createElement('div');
        leftVillage.className = 'north-pole-left-village';
        leftVillage.innerHTML = NORTH_POLE_VILLAGE_SVG;
        container.appendChild(leftVillage);

        const rightCorner = document.createElement('div');
        rightCorner.className = 'krudream-right-corner';
        rightCorner.innerHTML = KRUDREAM_AND_VILLAGE_RIGHT_SVG;
        container.appendChild(rightCorner);

        const speechBubble = document.createElement('div');
        speechBubble.id = 'kd-speech-bubble';
        speechBubble.className = 'kd-speech-bubble';
        speechBubble.textContent = 'สู้ ๆ นะเด็ก ๆ ครูดรีมเป็นกำลังใจให้!';
        container.appendChild(speechBubble);

        const sleighEl = document.createElement('div');
        sleighEl.id = 'festive-santa-sleigh';
        sleighEl.title = 'คลิกที่ซานต้าเพื่อโปรยของขวัญ!';
        sleighEl.innerHTML = ARTISTIC_SANTA_SLEIGH_SVG;
        container.appendChild(sleighEl);

        document.body.appendChild(container);

        activePhysicsEngine = startFestivePhysicsEngine(canvas, sleighEl);

        sleighEl.addEventListener('click', (e) => {
            if (activePhysicsEngine) activePhysicsEngine.triggerSantaClickGiftShower(e);
        });

        let speechTimeout = null;
        function showBubbleMessage(text, isLeft = false, durationMs = 3200) {
            speechBubble.textContent = text;
            speechBubble.classList.toggle('left-mode', isLeft);
            speechBubble.classList.add('visible');
            clearTimeout(speechTimeout);
            speechTimeout = setTimeout(() => {
                speechBubble.classList.remove('visible');
            }, durationMs);
        }

        // 1. ครูดรีม -> สุ่มท่าทาง 3 แบบทุกครั้งที่กด (กดซ้ำได้ไม่จำกัดรอบ!)
        const teacherMessages = [
            'สู้ ๆ นะเด็ก ๆ ครูดรีมเป็นกำลังใจให้!',
            'ลองกดที่ซานต้าด้านบนดูสิ มีของขวัญหล่นด้วยนะ!',
            'ตั้งใจอ่านโจทย์ให้ครบทุกข้อนะ!',
            'สุขสันต์วันคริสต์มาสและปีใหม่จ้า!',
            'ทำข้อสอบได้เต็มแน่นอน เก่งมาก!'
        ];
        const teacherActions = [
            [
                { transform: 'translateY(0) scale(1.06, 0.92)' },
                { transform: 'translateY(-22px) scale(0.95, 1.06)' },
                { transform: 'translateY(0) scale(1, 1)' }
            ],
            [
                { transform: 'rotate(0deg) scale(1)' },
                { transform: 'rotate(-8deg) translateY(-10px) scale(1.03)' },
                { transform: 'rotate(8deg) translateY(-10px) scale(1.03)' },
                { transform: 'rotate(0deg) scale(1)' }
            ],
            [
                { transform: 'scale(1)' },
                { transform: 'scale(1.12, 0.9) translateY(2px)' },
                { transform: 'scale(0.94, 1.1) translateY(-16px)' },
                { transform: 'scale(1)' }
            ]
        ];
        let msgIdx = 0;
        let kdActionIdx = 0;

        function triggerTeacherGreeting(triggerBurst = true) {
            const kdEl = document.getElementById('festiveKruDream');
            if (kdEl) {
                const frames = teacherActions[kdActionIdx % teacherActions.length];
                kdActionIdx++;
                playRepeatableCharacterAction(kdEl, frames, 650);

                if (triggerBurst && activePhysicsEngine) {
                    const rect = kdEl.getBoundingClientRect();
                    activePhysicsEngine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, '#fbbf24');
                }
            }
            showBubbleMessage(teacherMessages[msgIdx % teacherMessages.length], false, 3400);
            msgIdx++;
        }

        const kdChar = document.getElementById('festiveKruDream');
        if (kdChar) {
            kdChar.addEventListener('click', () => triggerTeacherGreeting(true));
            setTimeout(() => triggerTeacherGreeting(false), 2000);
        }

        // 2. Gingerbread Man -> สลับท่าตีลังกา 360° / กระโดดเต้นส่ายสะโพก (กดซ้ำได้ไม่จำกัด!)
        const gingerActions = [
            [
                { transform: 'translateY(0) rotate(0deg)' },
                { transform: 'translateY(-40px) rotate(-180deg)' },
                { transform: 'translateY(0) rotate(-360deg)' }
            ],
            [
                { transform: 'translateY(0) rotate(0deg) scale(1)' },
                { transform: 'translateY(-18px) rotate(18deg) scale(1.08)' },
                { transform: 'translateY(-18px) rotate(-18deg) scale(1.08)' },
                { transform: 'translateY(0) rotate(0deg) scale(1)' }
            ]
        ];
        let gingerActionIdx = 0;
        const gingerChar = document.getElementById('festiveGingerbread');
        if (gingerChar) {
            gingerChar.addEventListener('click', () => {
                const frames = gingerActions[gingerActionIdx % gingerActions.length];
                gingerActionIdx++;
                playRepeatableCharacterAction(gingerChar, frames, 700);
                const rect = gingerChar.getBoundingClientRect();
                if (activePhysicsEngine) {
                    activePhysicsEngine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, '#f59e0b');
                }
            });
        }

        // 3. หมีขั้วโลก -> สลับท่ากระโดดดีใจ / หมุนตัวส่ายหัว (กดซ้ำได้ไม่จำกัด!)
        const bearActions = [
            [
                { transform: 'translateY(0) scale(1.08, 0.9)' },
                { transform: 'translateY(-24px) scale(0.94, 1.08) rotate(-6deg)' },
                { transform: 'translateY(0) scale(1, 1)' }
            ],
            [
                { transform: 'rotate(0deg) scale(1)' },
                { transform: 'rotate(-10deg) translateY(-8px)' },
                { transform: 'rotate(10deg) translateY(-8px)' },
                { transform: 'rotate(0deg) scale(1)' }
            ]
        ];
        const bearMessages = [
            'โฮ่ง ๆ! สู้ ๆ นะคนเก่ง!',
            'อากาศหนาว ๆ แบบนี้ ตั้งใจอ่านโจทย์นะ!',
            'เย้! วันนี้ต้องได้คะแนนเต็มแน่นอน!'
        ];
        let bearActionIdx = 0;
        const bearChar = document.getElementById('festivePolarBear');
        if (bearChar) {
            bearChar.addEventListener('click', () => {
                const frames = bearActions[bearActionIdx % bearActions.length];
                showBubbleMessage(bearMessages[bearActionIdx % bearMessages.length], true, 2600);
                bearActionIdx++;
                playRepeatableCharacterAction(bearChar, frames, 650);
                const rect = bearChar.getBoundingClientRect();
                if (activePhysicsEngine) {
                    activePhysicsEngine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.4, '#38bdf8');
                }
            });
        }

        // 4. ตุ๊กตาหิมะ -> โยกตัวเด้งดึ๋ง + โปรยเกล็ดหิมะประกาย
        const snowmanChar = document.getElementById('festiveSnowman');
        if (snowmanChar) {
            snowmanChar.addEventListener('click', () => {
                playRepeatableCharacterAction(snowmanChar, [
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.12, 0.88) rotate(-6deg)' },
                    { transform: 'scale(0.95, 1.08) translateY(-14px) rotate(6deg)' },
                    { transform: 'scale(1)' }
                ], 620);
                const rect = snowmanChar.getBoundingClientRect();
                if (activePhysicsEngine) {
                    activePhysicsEngine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.4, '#bae6fd');
                }
            });
        }

        // 5. ต้นคริสต์มาสมุมขวาล่าง -> เขย่าพุ่มไม้โปรยแสงทอง
        const cornerTree = document.getElementById('festive3DTree');
        if (cornerTree) {
            cornerTree.addEventListener('click', () => {
                playRepeatableCharacterAction(cornerTree, [
                    { transform: 'rotate(0deg)' },
                    { transform: 'rotate(-4deg) scale(1.03)' },
                    { transform: 'rotate(4deg) scale(1.03)' },
                    { transform: 'rotate(-2deg)' },
                    { transform: 'rotate(0deg)' }
                ], 560);
                const rect = cornerTree.getBoundingClientRect();
                if (activePhysicsEngine) {
                    activePhysicsEngine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.25, '#fde047');
                }
            });
        }
    }

    function removeFestiveStage() {
        if (mainAnimationFrameId) {
            cancelAnimationFrame(mainAnimationFrameId);
            mainAnimationFrameId = null;
        }
        if (resizeHandler) {
            window.removeEventListener('resize', resizeHandler);
            resizeHandler = null;
        }
        activePhysicsEngine = null;
        const container = document.getElementById('festive-stage-container');
        if (container) container.remove();
    }

    function applyGlobalTheme(themeName) {
        const cleanTheme = themeName === 'christmas' ? 'christmas' : 'default';
        localStorage.setItem(THEME_CACHE_KEY, cleanTheme);

        if (cleanTheme === 'christmas') {
            document.documentElement.classList.add('theme-christmas');
            if (document.body) createFestiveStage();
            else window.addEventListener('DOMContentLoaded', createFestiveStage, { once: true });
        } else {
            document.documentElement.classList.remove('theme-christmas');
            removeFestiveStage();
        }

        window.dispatchEvent(new CustomEvent('globalThemeChanged', { detail: { theme: cleanTheme } }));
    }

    const cachedTheme = localStorage.getItem(THEME_CACHE_KEY) || 'christmas';
    applyGlobalTheme(cachedTheme);

    async function initGlobalThemeSync() {
        if (!window.supabase) return;
        const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        try {
            const { data } = await client
                .from('system_settings')
                .select('value')
                .eq('key', 'active_theme')
                .maybeSingle();

            if (data && data.value) {
                applyGlobalTheme(data.value);
            }
        } catch (err) {
            console.warn('Theme sync load warning:', err);
        }

        client
            .channel('global-theme-sync-channel')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'system_settings', filter: 'key=eq.active_theme' },
                (payload) => {
                    const nextTheme = payload.new?.value;
                    if (nextTheme) {
                        applyGlobalTheme(nextTheme);
                        if (window.Swal && !window.location.pathname.includes('admin_themes')) {
                            const label = nextTheme === 'christmas'
                                ? 'เปลี่ยนเป็นธีม Christmas & New Year แล้ว'
                                : 'กลับสู่ธีมมาตรฐาน (Deep Ocean Blue) แล้ว';
                            Swal.mixin({
                                toast: true,
                                position: 'bottom-end',
                                showConfirmButton: false,
                                timer: 3000
                            }).fire({ icon: 'info', title: label });
                        }
                    }
                }
            )
            .subscribe();
    }

    window.GlobalThemeManager = {
        apply: applyGlobalTheme,
        getCurrent: () => localStorage.getItem(THEME_CACHE_KEY) || 'default',
        spawnSparkle: (x, y, color = '#fde047') => {
            if (activePhysicsEngine) activePhysicsEngine.spawnSparkleBurst(x, y, color);
        },
        showToastGreeting: (msg) => {
            const bubble = document.getElementById('kd-speech-bubble');
            if (bubble) {
                bubble.textContent = msg;
                bubble.classList.remove('left-mode');
                bubble.classList.add('visible');
                setTimeout(() => bubble.classList.remove('visible'), 3200);
            }
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGlobalThemeSync);
    } else {
        initGlobalThemeSync();
    }
})();
