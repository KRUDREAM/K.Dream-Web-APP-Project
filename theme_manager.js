// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (North Pole Chibi Village Edition - No Emoji)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';

    let mainAnimationFrameId = null;
    let resizeHandler = null;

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
           2. FESTIVE STAGE & ARTICULATED CHARACTER ANIMATIONS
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
            0% { opacity: 0.4; transform: scale(0.9); }
            100% { opacity: 0.95; transform: scale(1.06); }
        }

        /* =========================================================
           ZONE A: หมู่บ้านน้ำแข็งมุมซ้ายล่าง (Igloo + Polar Bear + Snowman)
           ========================================================= */
        .north-pole-left-village {
            position: fixed;
            bottom: 4px;
            left: 10px;
            width: 270px;
            height: 135px;
            pointer-events: none;
            z-index: 9999;
            transform-origin: bottom left;
        }
        @media (max-width: 640px) {
            .north-pole-left-village {
                transform: scale(0.66);
                left: 4px;
                bottom: 2px;
            }
        }

        /* ปล่องควันจาก Igloo */
        .igloo-smoke-1 {
            animation: smokeRise 3.2s ease-out infinite;
        }
        .igloo-smoke-2 {
            animation: smokeRise 3.2s ease-out 1.1s infinite;
        }
        .igloo-smoke-3 {
            animation: smokeRise 3.2s ease-out 2.2s infinite;
        }
        @keyframes smokeRise {
            0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
            30% { opacity: 0.75; }
            100% { opacity: 0; transform: translate(12px, -28px) scale(1.5); }
        }

        /* หมีขั้วโลกขยับดุ๊กดิ๊ก + กดคลิกได้ */
        .polar-bear-group {
            pointer-events: auto;
            cursor: pointer;
            transform-origin: 158px 116px;
            animation: polarBearIdle 3.2s ease-in-out infinite alternate;
        }
        .polar-bear-group.bear-happy-jump {
            animation: polarBearJump 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
        }
        @keyframes polarBearIdle {
            0% { transform: rotate(-2deg) scaleY(1); }
            50% { transform: rotate(1.5deg) scaleY(0.97); }
            100% { transform: rotate(-1deg) scaleY(1.02); }
        }
        @keyframes polarBearJump {
            0% { transform: translateY(0) scale(1.06, 0.92); }
            45% { transform: translateY(-22px) scale(0.95, 1.06) rotate(-5deg); }
            75% { transform: translateY(2px) scale(1.04, 0.95); }
            100% { transform: translateY(0) scale(1, 1); }
        }
        .polar-bear-head {
            transform-origin: 158px 88px;
            animation: bearHeadTilt 2.4s ease-in-out infinite alternate;
        }
        @keyframes bearHeadTilt {
            0% { transform: rotate(-4deg); }
            100% { transform: rotate(5deg); }
        }

        /* ตุ๊กตาหิมะมุมซ้ายล่าง */
        .snowman-group {
            transform-origin: 228px 118px;
            animation: snowmanBounce 3.4s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
        }
        @keyframes snowmanBounce {
            0%, 100% { transform: translateY(0) rotate(-2deg); }
            50% { transform: translateY(-5px) rotate(3deg); }
        }
        .snowman-arm-wave {
            transform-origin: 238px 82px;
            animation: armWaveGentle 1.6s ease-in-out infinite alternate;
        }

        /* =========================================================
           ZONE B: ครูดรีมเต็มตัว + Gingerbread Man มุมขวาล่าง
           ========================================================= */
        .krudream-right-corner {
            position: fixed;
            bottom: 4px;
            right: 12px;
            width: 245px;
            height: 175px;
            pointer-events: none;
            z-index: 9999;
            transform-origin: bottom right;
        }
        @media (max-width: 640px) {
            .krudream-right-corner {
                transform: scale(0.68);
                right: 4px;
                bottom: 2px;
            }
        }

        /* ตัวครูดรีม (คลิกทักทายได้) */
        .krudream-character-root {
            pointer-events: auto;
            cursor: pointer;
            transform-origin: 165px 162px;
            animation: characterBreathingBounce 2.8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
        }
        .krudream-character-root.teacher-cheer {
            animation: teacherHappyHop 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
        }
        @keyframes characterBreathingBounce {
            0%, 100% { transform: translateY(0px) scale(1, 1); }
            50% { transform: translateY(-4px) scale(0.99, 1.015); }
        }
        @keyframes teacherHappyHop {
            0% { transform: translateY(0) scale(1.05, 0.94); }
            45% { transform: translateY(-18px) scale(0.96, 1.05); }
            100% { transform: translateY(0) scale(1, 1); }
        }

        /* ชิ้นส่วนเคลื่อนไหวแยกของครูดรีม */
        .kd-head-group {
            transform-origin: 165px 86px;
            animation: kdHeadSway 3.2s ease-in-out infinite alternate;
        }
        @keyframes kdHeadSway {
            0% { transform: rotate(-3.5deg); }
            100% { transform: rotate(3.5deg); }
        }
        .kd-ponytail-hair {
            transform-origin: 184px 44px;
            animation: kdPonytailSwing 2.2s ease-in-out infinite alternate;
        }
        @keyframes kdPonytailSwing {
            0% { transform: rotate(-6deg); }
            100% { transform: rotate(8deg); }
        }
        .kd-santa-pom {
            transform-origin: 142px 24px;
            animation: kdPonytailSwing 1.8s ease-in-out infinite alternate;
        }
        .kd-waving-arm {
            transform-origin: 145px 96px;
            animation: kdHandWave 1.15s cubic-bezier(0.37, 0, 0.63, 1) infinite alternate;
        }
        @keyframes kdHandWave {
            0% { transform: rotate(-16deg); }
            100% { transform: rotate(22deg); }
        }
        @keyframes armWaveGentle {
            0% { transform: rotate(-12deg); }
            100% { transform: rotate(18deg); }
        }

        /* กล่องคำพูดทักทายของครูดรีม */
        .kd-speech-bubble {
            position: fixed;
            bottom: 168px;
            right: 24px;
            background: rgba(255, 255, 255, 0.96);
            color: #881337;
            border: 1.5px solid #fbbf24;
            box-shadow: 0 10px 25px -5px rgba(76, 5, 25, 0.28);
            border-radius: 16px 16px 4px 16px;
            padding: 8px 13px;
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
        @media (max-width: 640px) {
            .kd-speech-bubble {
                bottom: 118px;
                right: 12px;
                font-size: 10px;
                padding: 6px 10px;
            }
        }

        /* มนุษย์ขนมปังขิง (Gingerbread Man - คลิกตีลังกาได้) */
        .gingerbread-group {
            pointer-events: auto;
            cursor: pointer;
            transform-origin: 72px 135px;
            animation: gingerBounce 1.7s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
        }
        .gingerbread-group.ginger-flip {
            animation: gingerBackflip 0.75s cubic-bezier(0.25, 1, 0.5, 1) !important;
        }
        @keyframes gingerBounce {
            0%, 100% { transform: translateY(0) rotate(-4deg); }
            30% { transform: translateY(2px) scale(1.06, 0.92) rotate(0deg); }
            60% { transform: translateY(-11px) scale(0.95, 1.05) rotate(5deg); }
        }
        @keyframes gingerBackflip {
            0% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-34px) rotate(-180deg); }
            100% { transform: translateY(0) rotate(-360deg); }
        }

        /* =========================================================
           ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้า (แก้ขอบตัดแหว่งแล้ว!)
           ========================================================= */
        #festive-santa-sleigh {
            position: fixed;
            top: 0;
            left: 0;
            width: 450px;
            height: 132px;
            pointer-events: none;
            z-index: 9999;
            will-change: transform, opacity;
            filter: drop-shadow(0 12px 20px rgba(15, 23, 42, 0.35));
            opacity: 0;
        }
        @media (max-width: 640px) {
            #festive-santa-sleigh {
                width: 295px;
                height: 86px;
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
    // CUSTOM VECTOR SVG 1: ขบวนซานต้า & กวางเรนเดียร์ (viewBox เผื่อระยะกระโดดแล้ว)
    // =========================================================================
    const ARTISTIC_SANTA_SLEIGH_SVG = `
        <svg viewBox="0 -22 560 165" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="sleighRichRed" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#be123c"/>
                    <stop offset="45%" stop-color="#881337"/>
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
                <linearGradient id="reindeerCoat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#b45309"/>
                    <stop offset="55%" stop-color="#78350f"/>
                    <stop offset="100%" stop-color="#451a03"/>
                </linearGradient>
                <radialGradient id="rudolphNoseAura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
                    <stop offset="30%" stop-color="#f87171" stop-opacity="0.95"/>
                    <stop offset="70%" stop-color="#dc2626" stop-opacity="0.45"/>
                    <stop offset="100%" stop-color="#dc2626" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="auroraTrail" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#fbbf24" stop-opacity="0"/>
                    <stop offset="50%" stop-color="#fde047" stop-opacity="0.28"/>
                    <stop offset="100%" stop-color="#fef9c3" stop-opacity="0.72"/>
                </linearGradient>
            </defs>

            <path d="M2 92 Q58 76 116 90 L116 99 Q58 88 2 102 Z" fill="url(#auroraTrail)"/>
            <path d="M16 76 Q66 64 114 76" stroke="#fde047" stroke-width="1.3" stroke-dasharray="5 5" opacity="0.7"/>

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
                    <path d="M52 58 C50 38, 61 29, 75 31 C86 33, 90 45, 85 58 Z" fill="#881337" stroke="#fda4af" stroke-width="0.7"/>
                    <path d="M68 32 L68 58" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round"/>
                    <path d="M52 48 Q69 52 86 47" stroke="#0f172a" stroke-width="4"/>
                    <rect x="65" y="45.5" width="7" height="6" rx="1.2" stroke="#fbbf24" stroke-width="1.5" fill="#1e293b"/>
                    <circle cx="70" cy="23" r="7.2" fill="#fed7aa"/>
                    <circle cx="73.5" cy="24" r="1.6" fill="#fb7185" opacity="0.65"/>
                    <circle cx="73" cy="21.5" r="1.8" stroke="#fbbf24" stroke-width="0.85" fill="rgba(255,255,255,0.25)"/>
                    <path d="M62 24 C61 36, 79 38, 79 24 C76 27, 66 27, 62 24 Z" fill="#ffffff"/>
                    <path d="M64 26 Q70 33 77 26" stroke="#e2e8f0" stroke-width="1" fill="none"/>
                    <path d="M62 18 C63 8, 74 7, 78 16 C69 14, 53 12, 46 18 C51 20, 57 19, 62 18 Z" fill="#9f1239"/>
                    <rect x="61" y="16.5" width="18" height="4" rx="2" fill="#ffffff"/>
                    <circle cx="45" cy="18.5" r="3" fill="#ffffff"/>
                    <path d="M77 37 Q86 35 93 40" stroke="#881337" stroke-width="5" stroke-linecap="round" fill="none"/>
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
                <ellipse cx="28" cy="30" rx="16" ry="8" fill="url(#reindeerCoat)"/>
                <ellipse cx="27" cy="33" rx="11" ry="4" fill="#d97706" opacity="0.45"/>
                <path d="M12 28 L5 23 L10 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L47 13 L54 15 L45 30 Z" fill="url(#reindeerCoat)"/>
                <ellipse cx="52" cy="14" rx="7" ry="4.5" fill="url(#reindeerCoat)"/>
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
                <ellipse cx="28" cy="30" rx="16.5" ry="8.2" fill="url(#reindeerCoat)"/>
                <ellipse cx="27" cy="33" rx="11.5" ry="4.2" fill="#d97706" opacity="0.45"/>
                <path d="M12 28 L5 23 L10 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L47 13 L54 15 L45 30 Z" fill="url(#reindeerCoat)"/>
                <ellipse cx="52" cy="14" rx="7" ry="4.5" fill="url(#reindeerCoat)"/>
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
                <ellipse cx="28" cy="30" rx="17" ry="8.5" fill="url(#reindeerCoat)"/>
                <ellipse cx="27" cy="33.5" rx="12" ry="4.5" fill="#d97706" opacity="0.5"/>
                <path d="M11 28 L4 23 L9 31 Z" fill="#fef3c7"/>
                <path d="M39 26 L48 12 L56 14 L46 30 Z" fill="url(#reindeerCoat)"/>
                <ellipse cx="53" cy="14" rx="7.4" ry="4.8" fill="url(#reindeerCoat)"/>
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
    // CUSTOM VECTOR SVG 2: หมู่บ้านน้ำแข็งมุมซ้ายล่าง (Igloo + Polar Bear + Snowman)
    // =========================================================================
    const NORTH_POLE_VILLAGE_SVG = `
        <svg viewBox="0 0 275 140" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="iglooDomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="55%" stop-color="#e0f2fe"/>
                    <stop offset="100%" stop-color="#bae6fd"/>
                </linearGradient>
                <linearGradient id="iglooTunnelGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#f0f9ff"/>
                    <stop offset="100%" stop-color="#7dd3fc"/>
                </linearGradient>
                <radialGradient id="iglooWarmDoor" cx="50%" cy="60%" r="55%">
                    <stop offset="0%" stop-color="#fef08a"/>
                    <stop offset="55%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#92400e"/>
                </radialGradient>
                <radialGradient id="polarBearFur" cx="40%" cy="30%" r="68%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="75%" stop-color="#f8fafc"/>
                    <stop offset="100%" stop-color="#cbd5e1"/>
                </radialGradient>
            </defs>

            <!-- ================= 1. กระท่อมน้ำแข็ง (IGLOO) ================= -->
            <g transform="translate(6, 36)">
                <!-- ปล่องควันน้ำแข็ง + ควันไฟอุ่น ๆ -->
                <rect x="44" y="8" width="11" height="12" rx="2" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.2"/>
                <circle class="igloo-smoke-1" cx="49" cy="4" r="3.5" fill="rgba(255,255,255,0.85)"/>
                <circle class="igloo-smoke-2" cx="51" cy="2" r="4.5" fill="rgba(241,245,249,0.75)"/>
                <circle class="igloo-smoke-3" cx="48" cy="3" r="4" fill="rgba(224,242,254,0.65)"/>

                <!-- โดมหลักของ Igloo -->
                <path d="M10 88 C10 38, 102 38, 102 88 Z" fill="url(#iglooDomeGrad)" stroke="#7dd3fc" stroke-width="1.4"/>
                <!-- เส้นรอยต่อก้อนน้ำแข็ง -->
                <path d="M22 60 Q56 54 90 60" stroke="#7dd3fc" stroke-width="1.2" fill="none"/>
                <path d="M13 74 Q56 68 99 74" stroke="#7dd3fc" stroke-width="1.2" fill="none"/>
                <path d="M36 46 L36 58 M56 44 L56 56 M76 46 L76 58" stroke="#7dd3fc" stroke-width="1.2"/>
                <path d="M28 60 L28 72 M48 58 L48 70 M68 58 L68 70 M86 60 L86 72" stroke="#7dd3fc" stroke-width="1.2"/>

                <!-- อุโมงค์ทางเข้า + แสงไฟอุ่นสีทองด้านใน -->
                <path d="M72 88 C72 62, 114 62, 114 88 Z" fill="url(#iglooTunnelGrad)" stroke="#38bdf8" stroke-width="1.4"/>
                <path d="M80 88 C80 69, 106 69, 106 88 Z" fill="url(#iglooWarmDoor)"/>
                <!-- พวงมาลัยคริสต์มาสจิ๋วเหนือประตู Igloo -->
                <circle cx="93" cy="63" r="5" stroke="#065f46" stroke-width="2.5" fill="none"/>
                <circle cx="93" cy="58.5" r="1.5" fill="#dc2626"/>
            </g>

            <!-- ================= 2. หมีขั้วโลก (POLAR BEAR - คลิกกระโดดได้) ================= -->
            <g class="polar-bear-group" id="festivePolarBear">
                <!-- เงาใต้ตัวหมี -->
                <ellipse cx="158" cy="126" rx="22" ry="4.5" fill="rgba(15, 23, 42, 0.14)"/>
                <!-- ขาหลังและลำตัวอ้วนกลม -->
                <rect x="142" y="106" width="10" height="17" rx="5" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="0.8"/>
                <rect x="164" y="106" width="10" height="17" rx="5" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="0.8"/>
                <ellipse cx="158" cy="96" rx="20" ry="22" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="1"/>
                <ellipse cx="158" cy="98" rx="12" ry="14" fill="#ffffff"/>
                <!-- แขนหมีขั้วโลก -->
                <ellipse cx="139" cy="94" rx="5.5" ry="11" transform="rotate(18 139 94)" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                <ellipse cx="177" cy="94" rx="5.5" ry="11" transform="rotate(-18 177 94)" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>

                <!-- ผ้าพันคอสีเขียวมรกตขลิบทอง -->
                <path d="M143 78 Q158 84 173 78 L175 84 Q158 90 141 84 Z" fill="#065f46"/>
                <path d="M164 83 L169 97 L175 95 L170 81 Z" fill="#047857"/>
                <line x1="169" y1="95" x2="174" y2="93" stroke="#fbbf24" stroke-width="1.3"/>

                <!-- ส่วนหัวหมีขั้วโลก (ขยับเอียงไปมา) -->
                <g class="polar-bear-head">
                    <circle cx="144" cy="54" r="5.5" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                    <circle cx="144" cy="54" r="2.8" fill="#fecdd3"/>
                    <circle cx="172" cy="54" r="5.5" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                    <circle cx="172" cy="54" r="2.8" fill="#fecdd3"/>

                    <ellipse cx="158" cy="66" rx="18" ry="15" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="1"/>
                    <!-- ตาและแก้มชมพู -->
                    <circle cx="151" cy="63" r="2.1" fill="#0f172a"/>
                    <circle cx="151.7" cy="62.3" r="0.6" fill="#ffffff"/>
                    <circle cx="165" cy="63" r="2.1" fill="#0f172a"/>
                    <circle cx="165.7" cy="62.3" r="0.6" fill="#ffffff"/>
                    <circle cx="146" cy="68" r="2.5" fill="#fda4af" opacity="0.6"/>
                    <circle cx="170" cy="68" r="2.5" fill="#fda4af" opacity="0.6"/>
                    <!-- จมูกและปาก -->
                    <ellipse cx="158" cy="69" rx="5.5" ry="4" fill="#f1f5f9"/>
                    <ellipse cx="158" cy="67.5" rx="2.6" ry="1.8" fill="#1e293b"/>
                    <path d="M155 71 Q158 73.5 161 71" stroke="#334155" stroke-width="1.2" stroke-linecap="round" fill="none"/>
                </g>
            </g>

            <!-- ================= 3. ตุ๊กตาหิมะ (SNOWMAN) ================= -->
            <g class="snowman-group">
                <ellipse cx="226" cy="126" rx="18" ry="4" fill="rgba(15, 23, 42, 0.14)"/>
                <!-- แขนกิ่งไม้ -->
                <path d="M210 86 L196 76" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
                <g class="snowman-arm-wave">
                    <path d="M240 86 L255 72 M249 77 L252 68" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
                </g>
                <!-- ลำตัวและหัว -->
                <circle cx="226" cy="106" r="18" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                <circle cx="226" cy="83" r="13.5" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                <circle cx="226" cy="79" r="1.6" fill="#1e293b"/>
                <circle cx="226" cy="86" r="1.6" fill="#1e293b"/>
                <!-- ผ้าพันคอแดง -->
                <rect x="213" y="69" width="26" height="5.5" rx="2.7" fill="#be123c"/>
                <path d="M216 74 L211 86 L217 87 L220 74 Z" fill="#991b1b"/>
                <!-- หัว -->
                <circle cx="226" cy="59" r="11" fill="url(#polarBearFur)" stroke="#cbd5e1" stroke-width="0.9"/>
                <circle cx="222" cy="56" r="1.5" fill="#0f172a"/>
                <circle cx="230" cy="56" r="1.5" fill="#0f172a"/>
                <polygon points="226,58 236,60 226,61.5" fill="#f97316"/>
                <!-- หมวกทรงสูง -->
                <ellipse cx="226" cy="49" rx="13" ry="3" fill="#1e293b"/>
                <rect x="218" y="37" width="16" height="12" rx="1.5" fill="#0f172a"/>
                <rect x="218" y="45" width="16" height="2.8" fill="#be123c"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG 3: ครูดรีมเต็มตัว + Gingerbread Man มุมขวาล่าง
    // (อิงคาแรกเตอร์ในภาพ: ผมหางม้าน้ำตาลเข้ม, หน้าม้า, ขยิบตาซ้าย, เสื้อกาวน์ขาว+ด้านในเขียวมรกต)
    // =========================================================================
    const KRUDREAM_AND_GINGERBREAD_SVG = `
        <svg viewBox="0 0 250 180" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="kdHairGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#5c2d16"/>
                    <stop offset="50%" stop-color="#3e1c0a"/>
                    <stop offset="100%" stop-color="#271005"/>
                </linearGradient>
                <linearGradient id="kdSkinGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#ffedd5"/>
                    <stop offset="100%" stop-color="#fed7aa"/>
                </linearGradient>
                <linearGradient id="kdCoatGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="75%" stop-color="#f1f5f9"/>
                    <stop offset="100%" stop-color="#cbd5e1"/>
                </linearGradient>
                <linearGradient id="gingerCookieGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#d97706"/>
                    <stop offset="60%" stop-color="#b45309"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </linearGradient>
            </defs>

            <!-- ================= 1. GINGERBREAD MAN (มนุษย์ขนมปังขิง) ================= -->
            <g class="gingerbread-group" id="festiveGingerbread">
                <!-- เงาใต้ตัว -->
                <ellipse cx="72" cy="166" rx="18" ry="4" fill="rgba(15, 23, 42, 0.16)"/>
                <!-- ขาซ้าย-ขวา -->
                <path d="M64 142 L57 160 C56 163, 62 165, 64 161 L70 146" fill="url(#gingerCookieGrad)" stroke="#78350f" stroke-width="1"/>
                <path d="M80 142 L87 160 C88 163, 82 165, 80 161 L74 146" fill="url(#gingerCookieGrad)" stroke="#78350f" stroke-width="1"/>
                <!-- แขนซ้าย-ขวา -->
                <path d="M58 122 L43 113 C40 111, 38 117, 42 119 L57 129" fill="url(#gingerCookieGrad)" stroke="#78350f" stroke-width="1"/>
                <path d="M86 122 L101 111 C104 109, 106 115, 102 117 L87 129" fill="url(#gingerCookieGrad)" stroke="#78350f" stroke-width="1"/>
                <!-- ลำตัว -->
                <rect x="58" y="116" width="28" height="30" rx="12" fill="url(#gingerCookieGrad)" stroke="#78350f" stroke-width="1"/>
                <!-- ลายน้ำตาลไอซิ่งสีขาวที่แขนและขา -->
                <path d="M45 114 Q47 118 44 120" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <path d="M99 112 Q97 116 100 118" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <path d="M58 156 Q62 154 64 157" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <path d="M80 157 Q82 154 86 156" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <!-- หูกระต่ายสีแดง + กระดุมไอซิ่ง -->
                <polygon points="72,118 66,115 66,121" fill="#dc2626"/>
                <polygon points="72,118 78,115 78,121" fill="#dc2626"/>
                <circle cx="72" cy="118" r="1.8" fill="#fbbf24"/>
                <circle cx="72" cy="127" r="2.3" fill="#ef4444"/>
                <circle cx="72" cy="135" r="2.3" fill="#10b981"/>
                <!-- หัวขนมปังขิง -->
                <circle cx="72" cy="102" r="15" fill="url(#gingerCookieGrad)" stroke="#78350f" stroke-width="1"/>
                <!-- ไอซิ่งหยักบนหัว -->
                <path d="M60 94 Q64 98 68 94 Q72 98 76 94 Q80 98 84 94" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
                <!-- ตา แก้ม รอยยิ้ม -->
                <circle cx="67" cy="101" r="2" fill="#ffffff"/>
                <circle cx="67" cy="101" r="1" fill="#0f172a"/>
                <circle cx="77" cy="101" r="2" fill="#ffffff"/>
                <circle cx="77" cy="101" r="1" fill="#0f172a"/>
                <circle cx="63" cy="105" r="2" fill="#fb7185" opacity="0.7"/>
                <circle cx="81" cy="105" r="2" fill="#fb7185" opacity="0.7"/>
                <path d="M67 107 Q72 112 77 107" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
            </g>

            <!-- ================= 2. ครูดรีมเต็มตัว (FULL-BODY ARTICULATED CHIBI) ================= -->
            <g class="krudream-character-root" id="festiveKruDream">
                <!-- เงาใต้เท้าครูดรีม -->
                <ellipse cx="166" cy="168" rx="28" ry="5.5" fill="rgba(15, 23, 42, 0.18)"/>

                <!-- ขาและรองเท้าบูทฤดูหนาวสีแดงเบอร์กันดีขอบเฟอร์ขาว -->
                <rect x="153" y="138" width="9" height="22" rx="4" fill="#fed7aa"/>
                <rect x="170" y="138" width="9" height="22" rx="4" fill="#fed7aa"/>
                <!-- รองเท้าบูทซ้าย -->
                <path d="M148 156 L163 156 L163 166 C163 168, 146 168, 146 164 C146 160, 148 158, 148 156 Z" fill="#881337"/>
                <rect x="150" y="153" width="13" height="4" rx="2" fill="#ffffff"/>
                <!-- รองเท้าบูทขวา -->
                <path d="M169 156 L184 156 C184 158, 186 160, 186 164 C186 168, 169 168, 169 166 Z" fill="#881337"/>
                <rect x="169" y="153" width="13" height="4" rx="2" fill="#ffffff"/>

                <!-- แขนขวาครูดรีม (ยกโบกมือทักทายตลอดเวลา!) -->
                <g class="kd-waving-arm">
                    <!-- แขนเสื้อกาวน์สีขาว -->
                    <path d="M149 95 L131 74 L139 68 L153 90 Z" fill="url(#kdCoatGrad)" stroke="#cbd5e1" stroke-width="0.9"/>
                    <!-- มือเล็ก ๆ โบกทักทาย -->
                    <circle cx="133" cy="69" r="5" fill="#fed7aa"/>
                    <path d="M130 65 L128 60 M133 64 L133 59 M136 65 L137 60" stroke="#fed7aa" stroke-width="2" stroke-linecap="round"/>
                </g>

                <!-- แขนซ้ายครูดรีม -->
                <path d="M182 95 L195 116 L187 120 L178 100 Z" fill="url(#kdCoatGrad)" stroke="#cbd5e1" stroke-width="0.9"/>
                <circle cx="192" cy="119" r="4.5" fill="#fed7aa"/>

                <!-- ลำตัว: เสื้อด้านในสีเขียวมรกต + กระโปรงสีกรมท่า + เสื้อกาวน์สีขาว -->
                <!-- กระโปรง -->
                <path d="M150 124 L182 124 L188 142 L144 142 Z" fill="#1e3a8a"/>
                <!-- เสื้อด้านในสีเขียวมรกต (เอกลักษณ์ในภาพ) -->
                <path d="M153 88 L179 88 L181 125 L151 125 Z" fill="#0f766e"/>
                <!-- เสื้อกาวน์สีขาวคลุมทับซ้าย-ขวา -->
                <path d="M148 88 L161 88 L160 138 L143 138 Z" fill="url(#kdCoatGrad)" stroke="#cbd5e1" stroke-width="0.9"/>
                <path d="M171 88 L184 88 L189 138 L172 138 Z" fill="url(#kdCoatGrad)" stroke="#cbd5e1" stroke-width="0.9"/>
                <!-- ปกเสื้อกาวน์ -->
                <polygon points="155,88 162,102 152,100" fill="#e2e8f0"/>
                <polygon points="177,88 170,102 180,100" fill="#e2e8f0"/>
                <!-- เข็มกลัดโบว์คริสต์มาสจิ๋วบนปกเสื้อ -->
                <circle cx="177" cy="105" r="2.5" fill="#be123c"/>
                <circle cx="177" cy="105" r="1" fill="#fde047"/>

                <!-- ส่วนศีรษะและทรงผมหางม้า (ขยับเอียงตามจังหวะ) -->
                <g class="kd-head-group">
                    <!-- ผมหางม้ายาวด้านหลัง (สะบัดพริ้ว) -->
                    <g class="kd-ponytail-hair">
                        <path d="M184 42 C208 38, 218 68, 204 94 C198 104, 186 104, 182 95 C192 88, 194 68, 183 54 Z" fill="url(#kdHairGrad)"/>
                        <!-- ไฮไลต์เงาผมหางม้า -->
                        <path d="M196 48 C206 58, 206 78, 198 90" stroke="#7c3f1d" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.65"/>
                        <!-- ยางรัดผมสีแดงทอง -->
                        <ellipse cx="185" cy="45" rx="4" ry="6.5" transform="rotate(-20 185 45)" fill="#be123c" stroke="#fbbf24" stroke-width="1"/>
                    </g>

                    <!-- โครงหน้า Chibi กลมมน -->
                    <path d="M142 54 C142 32, 190 32, 190 54 C190 76, 178 86, 166 86 C154 86, 142 76, 142 54 Z" fill="url(#kdSkinGrad)"/>

                    <!-- ผมด้านบนและหน้าม้าซิกแซกน่ารัก (ตามภาพต้นฉบับ) -->
                    <path d="M140 56 C138 30, 192 30, 192 56 C189 48, 185 44, 182 48 L178 43 L174 49 L170 43 L166 49 L162 43 L158 49 L154 43 L150 48 C147 44, 143 48, 140 56 Z" fill="url(#kdHairGrad)"/>
                    <!-- ปอยผมข้างแก้ม -->
                    <path d="M141 52 C139 64, 142 72, 146 75 C144 67, 144 59, 145 53 Z" fill="url(#kdHairGrad)"/>
                    <path d="M191 52 C193 64, 190 72, 186 75 C188 67, 188 59, 187 53 Z" fill="url(#kdHairGrad)"/>

                    <!-- คิ้วสีน้ำตาลเข้ม -->
                    <path d="M149 52 Q155 49 160 52" stroke="#3e1c0a" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                    <path d="M172 52 Q177 49 183 52" stroke="#3e1c0a" stroke-width="2.2" stroke-linecap="round" fill="none"/>

                    <!-- ดวงตาขวาโตสดใส + ประกายตา -->
                    <ellipse cx="155" cy="61" rx="4.5" ry="5.2" fill="#271005"/>
                    <circle cx="153.5" cy="59" r="1.8" fill="#ffffff"/>
                    <circle cx="156.8" cy="63" r="0.9" fill="#ffffff"/>
                    <!-- ขนตา -->
                    <path d="M150 58 L148 56" stroke="#271005" stroke-width="1.4" stroke-linecap="round"/>

                    <!-- ดวงตาซ้ายขยิบตา (Wink ตามภาพเป๊ะ!) -->
                    <path d="M172 61 Q177.5 56 183 61" stroke="#271005" stroke-width="2.4" stroke-linecap="round" fill="none"/>
                    <path d="M183 61 L185.5 59" stroke="#271005" stroke-width="1.4" stroke-linecap="round"/>

                    <!-- แก้มชมพูระเรื่อและรอยยิ้มสดใส -->
                    <ellipse cx="149" cy="68" rx="4.2" ry="2.5" fill="#fb7185" opacity="0.5"/>
                    <ellipse cx="183" cy="68" rx="4.2" ry="2.5" fill="#fb7185" opacity="0.5"/>
                    <path d="M161 72 Q166 76.5 171 72" stroke="#be123c" stroke-width="2" stroke-linecap="round" fill="none"/>

                    <!-- หมวกซานต้าจิ๋วเอียงน่ารักบนศีรษะครูดรีม -->
                    <g transform="translate(145, 16) rotate(-14)">
                        <path d="M6 22 C8 6, 26 4, 32 20 C22 17, 6 15, -4 23 C0 25, 4 23, 6 22 Z" fill="#9f1239"/>
                        <rect x="4" y="19" width="28" height="5.5" rx="2.7" fill="#ffffff"/>
                        <circle class="kd-santa-pom" cx="-5" cy="23.5" r="4" fill="#ffffff"/>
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

        // --- A. กองหิมะด้านล่าง ---
        const colStep = 4;
        let numCols = Math.ceil(width / colStep) + 2;
        let snowPile = new Float32Array(numCols);
        for (let i = 0; i < numCols; i++) {
            snowPile[i] = 7 + Math.sin(i * 0.07) * 3 + Math.cos(i * 0.03) * 2.2;
        }
        const maxPileHeight = 26;

        resizeHandler = () => {
            const oldPile = snowPile;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
            const nextCols = Math.ceil(width / colStep) + 2;
            const nextPile = new Float32Array(nextCols);
            for (let i = 0; i < nextCols; i++) {
                nextPile[i] = oldPile[i] !== undefined ? oldPile[i] : 8;
            }
            numCols = nextCols;
            snowPile = nextPile;
        };
        window.addEventListener('resize', resizeHandler);

        // --- B. เกล็ดหิมะนุ่มนวลสบายตา ---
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

        // --- C. กล่องของขวัญหล่นจากเลื่อน + เอฟเฟกต์ประกายหัวใจ/ดาวเมื่อคลิกตัวละคร ---
        const giftPalettes = [
            { box: '#991b1b', ribbon: '#fde047' },
            { box: '#065f46', ribbon: '#fbbf24' },
            { box: '#b45309', ribbon: '#ffffff' },
            { box: '#1e3a8a', ribbon: '#fde047' }
        ];
        const fallingGifts = [];
        const burstParticles = [];

        function spawnGiftBox(x, y) {
            const palette = giftPalettes[Math.floor(Math.random() * giftPalettes.length)];
            fallingGifts.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.3) * 1.4,
                vy: 0.6,
                gravity: 0.14,
                size: width < 640 ? 15 : 20,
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
            for (let i = 0; i < 14; i++) {
                const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
                const speed = 1.8 + Math.random() * 2.5;
                burstParticles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 1.2,
                    size: 2.5 + Math.random() * 2.5,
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

        // --- D. เส้นทางบินซานต้าหลายระดับ (Multi-Path Dynamic Flight) ---
        let flightState = {
            active: false,
            cooldownTimer: 50,
            progress: 0,
            duration: 950,
            startY: 120,
            endY: 160,
            waveAmp: 35,
            waveFreq: 2.5,
            giftsDroppedInRun: 0,
            nextDropProgress: 0.3
        };

        function launchNewSleighFlight() {
            const minSafeY = 78;
            const maxSafeY = Math.max(210, height * 0.58);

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
                flightState.cooldownTimer = 340 + Math.floor(Math.random() * 220);
                return;
            }

            const sleighWidth = width < 640 ? 295 : 450;
            const startX = -sleighWidth - 40;
            const endX = width + 60;

            const currentX = startX + (endX - startX) * t;
            const linearY = flightState.startY + (flightState.endY - flightState.startY) * t;
            const waveY = Math.sin(t * Math.PI * flightState.waveFreq) * flightState.waveAmp;
            const currentY = linearY + waveY;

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

        // --- E. Main Render Loop ---
        function animate() {
            ctx.clearRect(0, 0, width, height);

            updateSleighFlight();

            // เกล็ดหิมะ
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
                        const deposit = f.radius * 0.15;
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

            // เกลี่ยเนินหิมะ
            for (let i = 1; i < numCols - 1; i++) {
                snowPile[i] = (snowPile[i - 1] + snowPile[i] * 2 + snowPile[i + 1]) / 4;
                if (snowPile[i] > maxPileHeight) snowPile[i] -= 0.015;
            }

            // กล่องของขวัญกระเด้งบนหิมะ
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
                            snowPile[colIdx] = Math.max(4, snowPile[colIdx] - 2.5);
                        } else {
                            g.settled = true;
                            g.angle = (Math.random() - 0.5) * 0.25;
                        }
                    }
                } else {
                    g.life -= 0.0045;
                }

                drawGiftBox(g);
                if (g.life <= 0) fallingGifts.splice(i, 1);
            }

            // ประกายดาวเวลาคลิกที่ตัวละคร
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

            // วาดกองหิมะด้านล่างสุดของหน้าจอ
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(0, height);
            for (let i = 0; i < numCols; i++) {
                ctx.lineTo(i * colStep, height - snowPile[i]);
            }
            ctx.lineTo(width, height);
            ctx.closePath();

            const pileGradient = ctx.createLinearGradient(0, height - maxPileHeight, 0, height);
            pileGradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
            pileGradient.addColorStop(0.6, 'rgba(241, 245, 249, 0.92)');
            pileGradient.addColorStop(1, 'rgba(224, 242, 254, 0.96)');

            ctx.shadowColor = 'rgba(14, 165, 233, 0.2)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = -2;
            ctx.fillStyle = pileGradient;
            ctx.fill();
            ctx.restore();

            mainAnimationFrameId = requestAnimationFrame(animate);
        }

        animate();

        return { spawnSparkleBurst };
    }

    function createFestiveStage() {
        if (document.getElementById('festive-stage-container')) return;

        const container = document.createElement('div');
        container.id = 'festive-stage-container';

        // 1. Canvas หิมะตก + กองหิมะ + กล่องของขวัญกระเด้ง
        const canvas = document.createElement('canvas');
        canvas.id = 'festive-physics-canvas';
        container.appendChild(canvas);

        // 2. สายไฟประดับด้านบน
        const fairyLights = document.createElement('div');
        fairyLights.className = 'festive-fairy-lights';
        fairyLights.innerHTML = FAIRY_LIGHTS_SVG;
        container.appendChild(fairyLights);

        // 3. หมู่บ้านน้ำแข็งมุมซ้ายล่าง (Igloo + Polar Bear + Snowman)
        const leftVillage = document.createElement('div');
        leftVillage.className = 'north-pole-left-village';
        leftVillage.innerHTML = NORTH_POLE_VILLAGE_SVG;
        container.appendChild(leftVillage);

        // 4. ครูดรีมเต็มตัว + Gingerbread Man มุมขวาล่าง
        const rightCorner = document.createElement('div');
        rightCorner.className = 'krudream-right-corner';
        rightCorner.innerHTML = KRUDREAM_AND_GINGERBREAD_SVG;
        container.appendChild(rightCorner);

        // 5. กล่องข้อความทักทายของครูดรีม
        const speechBubble = document.createElement('div');
        speechBubble.id = 'kd-speech-bubble';
        speechBubble.className = 'kd-speech-bubble';
        speechBubble.textContent = 'สู้ ๆ นะเด็ก ๆ ครูดรีมเป็นกำลังใจให้!';
        container.appendChild(speechBubble);

        // 6. ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้า
        const sleighEl = document.createElement('div');
        sleighEl.id = 'festive-santa-sleigh';
        sleighEl.innerHTML = ARTISTIC_SANTA_SLEIGH_SVG;
        container.appendChild(sleighEl);

        document.body.appendChild(container);

        const engine = startFestivePhysicsEngine(canvas, sleighEl);

        // =====================================================================
        // INTERACTIVE CHARACTER EVENTS (คลิก/แตะที่ตัวละครเพื่อเล่นโต้ตอบ)
        // =====================================================================
        const teacherMessages = [
            'สู้ ๆ นะเด็ก ๆ ครูดรีมเป็นกำลังใจให้!',
            'ตั้งใจอ่านโจทย์ให้ครบทุกข้อนะ!',
            'สุขสันต์วันคริสต์มาสและปีใหม่จ้า!',
            'ทำข้อสอบได้เต็มแน่นอน เก่งมาก!',
            'มีข้อสงสัยตรงไหนทักถามครูดรีมได้เสมอ!'
        ];
        let speechTimeout = null;
        let msgIdx = 0;

        function triggerTeacherGreeting(e) {
            const kdEl = document.getElementById('festiveKruDream');
            if (kdEl) {
                kdEl.classList.remove('teacher-cheer');
                void kdEl.offsetWidth;
                kdEl.classList.add('teacher-cheer');
            }

            speechBubble.textContent = teacherMessages[msgIdx % teacherMessages.length];
            msgIdx++;
            speechBubble.classList.add('visible');

            if (engine && e) {
                const rect = kdEl.getBoundingClientRect();
                engine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, '#fbbf24');
            }

            clearTimeout(speechTimeout);
            speechTimeout = setTimeout(() => {
                speechBubble.classList.remove('visible');
            }, 3400);
        }

        const kdChar = document.getElementById('festiveKruDream');
        if (kdChar) {
            kdChar.addEventListener('click', triggerTeacherGreeting);
            // ทักทายอัตโนมัติ 1 ครั้งหลังโหลดหน้าเว็บ 2.2 วินาที
            setTimeout(() => triggerTeacherGreeting(null), 2200);
        }

        // คลิกที่ Gingerbread Man -> กระโดดตีลังกา 360 องศา!
        const gingerChar = document.getElementById('festiveGingerbread');
        if (gingerChar) {
            gingerChar.addEventListener('click', () => {
                gingerChar.classList.remove('ginger-flip');
                void gingerChar.offsetWidth;
                gingerChar.classList.add('ginger-flip');
                const rect = gingerChar.getBoundingClientRect();
                if (engine) {
                    engine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, '#f59e0b');
                }
            });
        }

        // คลิกที่หมีขั้วโลก -> กระโดดดีใจพร้อมประกายสีฟ้า!
        const bearChar = document.getElementById('festivePolarBear');
        if (bearChar) {
            bearChar.addEventListener('click', () => {
                bearChar.classList.remove('bear-happy-jump');
                void bearChar.offsetWidth;
                bearChar.classList.add('bear-happy-jump');
                const rect = bearChar.getBoundingClientRect();
                if (engine) {
                    engine.spawnSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.4, '#38bdf8');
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
        getCurrent: () => localStorage.getItem(THEME_CACHE_KEY) || 'default'
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGlobalThemeSync);
    } else {
        initGlobalThemeSync();
    }
})();
