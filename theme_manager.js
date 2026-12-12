// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (Cinematic Vector Edition - No Emoji)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';

    let snowAnimationFrameId = null;
    let snowResizeHandler = null;
    let isStormMode = false;

    // 1. ฉีด CSS สำหรับธีม Christmas (โทนแดงเข้ม-เขียวเข้ม-ทอง) และ Standard Blue (โทนน้ำเงินลึกมีมิติ)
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
           2. FESTIVE STAGE (Canvas Snow Pile, Fairy Lights, Ornaments & Santa)
           ========================================================= */
        #festive-stage-container {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 9998;
            overflow: hidden;
        }

        #festive-snow-canvas {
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
            height: 28px;
            pointer-events: none;
            z-index: 9997;
            overflow: hidden;
        }
        @media (min-width: 640px) {
            .festive-fairy-lights {
                top: 72px;
            }
        }
        .bulb-glow-gold { animation: bulbPulse 2.2s ease-in-out infinite alternate; }
        .bulb-glow-crimson { animation: bulbPulse 2.6s ease-in-out 0.6s infinite alternate; }
        .bulb-glow-emerald { animation: bulbPulse 2.4s ease-in-out 1.2s infinite alternate; }
        .bulb-glow-ice { animation: bulbPulse 2.8s ease-in-out 1.8s infinite alternate; }

        @keyframes bulbPulse {
            0% { opacity: 0.45; transform: scale(0.92); }
            100% { opacity: 1; transform: scale(1.08); }
        }

        /* ของตกแต่งกิ่งสนและลูกบอลมุมล่างซ้าย-ขวา */
        .festive-corner-left {
            position: fixed;
            bottom: 0;
            left: -6px;
            width: 135px;
            height: 110px;
            pointer-events: none;
            z-index: 9999;
        }
        .festive-corner-right {
            position: fixed;
            bottom: 0;
            right: -6px;
            width: 135px;
            height: 110px;
            pointer-events: none;
            z-index: 9999;
            transform: scaleX(-1);
        }
        @media (max-width: 640px) {
            .festive-corner-left, .festive-corner-right {
                width: 90px;
                height: 75px;
                opacity: 0.85;
            }
        }
        .ornament-swing {
            transform-origin: top center;
            animation: ornamentSwing 3.8s ease-in-out infinite alternate;
        }
        @keyframes ornamentSwing {
            0% { transform: rotate(-5deg); }
            100% { transform: rotate(5deg); }
        }

        /* ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้าบินผ่าน */
        .reindeer-sleigh-flight {
            position: fixed;
            top: 82px;
            left: -520px;
            width: 470px;
            height: 110px;
            pointer-events: none;
            z-index: 9999;
            filter: drop-shadow(0 10px 18px rgba(15, 23, 42, 0.42));
            animation: sleighFlyAcross 24s cubic-bezier(0.37, 0, 0.63, 1) infinite;
        }
        @media (max-width: 640px) {
            .reindeer-sleigh-flight {
                width: 310px;
                height: 74px;
                top: 72px;
            }
        }
        .reindeer-sleigh-flight.fast-summon {
            animation: sleighSummonOnce 9s cubic-bezier(0.25, 0.8, 0.25, 1) forwards !important;
        }

        /* อนิเมชันขากวางวิ่งกระโจน */
        .reindeer-gallop-1 {
            transform-origin: center;
            animation: reindeerGallop 0.55s ease-in-out infinite alternate;
        }
        .reindeer-gallop-2 {
            transform-origin: center;
            animation: reindeerGallop 0.55s ease-in-out 0.18s infinite alternate;
        }
        .reindeer-gallop-3 {
            transform-origin: center;
            animation: reindeerGallop 0.55s ease-in-out 0.36s infinite alternate;
        }
        @keyframes reindeerGallop {
            0% { transform: translateY(0px) rotate(-3deg); }
            100% { transform: translateY(-5px) rotate(3deg); }
        }

        /* ละอองดาวท้ายเลื่อนซานต้า */
        .stardust-twinkle {
            animation: starTwinkle 1.1s ease-in-out infinite alternate;
        }
        @keyframes starTwinkle {
            0% { opacity: 0.25; transform: scale(0.7); }
            100% { opacity: 1; transform: scale(1.25); }
        }

        @keyframes sleighFlyAcross {
            0% {
                transform: translateX(0) translateY(0px) rotate(-2deg);
                opacity: 0;
            }
            5% { opacity: 1; }
            25% { transform: translateX(35vw) translateY(-16px) rotate(-3deg); }
            50% { transform: translateX(75vw) translateY(8px) rotate(1.5deg); }
            75% { transform: translateX(112vw) translateY(-12px) rotate(-2deg); opacity: 1; }
            93% { opacity: 0; }
            100% {
                transform: translateX(calc(100vw + 560px)) translateY(0px) rotate(0deg);
                opacity: 0;
            }
        }

        @keyframes sleighSummonOnce {
            0% {
                left: -500px;
                transform: translateY(15px) rotate(-4deg);
                opacity: 0;
            }
            10% { opacity: 1; }
            50% {
                transform: translateY(-18px) rotate(-1deg);
            }
            90% { opacity: 1; }
            100% {
                left: calc(100vw + 520px);
                transform: translateY(0px) rotate(2deg);
                opacity: 0;
            }
        }

        /* ปุ่มควบคุมเอฟเฟกต์เทศกาลแบบลอยตัว (มุมขวาล่าง เหนือกองหิมะ) */
        #festive-control-dock {
            position: fixed;
            bottom: 34px;
            right: 16px;
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 6px;
            pointer-events: auto;
        }
        .festive-dock-btn {
            background: rgba(76, 5, 25, 0.88);
            backdrop-filter: blur(10px);
            color: #fef3c7;
            border: 1px solid rgba(251, 191, 36, 0.45);
            box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
            transition: all 0.2s ease;
        }
        .festive-dock-btn:hover {
            background: rgba(127, 29, 29, 0.96);
            transform: translateY(-2px);
            border-color: #fcd34d;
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
    // CUSTOM VECTOR SVG: ขบวนซานต้าและกวางเรนเดียร์ 3 ตัว (Cinematic Edition)
    // =========================================================================
    const CINEMATIC_SANTA_SLEIGH_SVG = `
        <svg viewBox="0 0 540 125" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="sleighBodyGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#991b1b"/>
                    <stop offset="55%" stop-color="#7f1d1d"/>
                    <stop offset="100%" stop-color="#450a0a"/>
                </linearGradient>
                <linearGradient id="goldTrimGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#b45309"/>
                    <stop offset="40%" stop-color="#fde047"/>
                    <stop offset="75%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#92400e"/>
                </linearGradient>
                <linearGradient id="deerBodyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#a16207"/>
                    <stop offset="50%" stop-color="#78350f"/>
                    <stop offset="100%" stop-color="#451a03"/>
                </linearGradient>
                <radialGradient id="rudolphNoseGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#fca5a5" stop-opacity="1"/>
                    <stop offset="45%" stop-color="#ef4444" stop-opacity="0.85"/>
                    <stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="magicTrailGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#fbbf24" stop-opacity="0"/>
                    <stop offset="65%" stop-color="#fde047" stop-opacity="0.35"/>
                    <stop offset="100%" stop-color="#fef9c3" stop-opacity="0.75"/>
                </linearGradient>
            </defs>

            <!-- หางแสงเวทมนตร์สีทองพาดยาวด้านหลังเลื่อน -->
            <path d="M4 86 Q60 72 115 84 L115 92 Q60 84 4 94 Z" fill="url(#magicTrailGrad)"/>
            <path d="M18 72 Q68 62 112 72" stroke="#fde047" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.75"/>

            <!-- ละอองดาวระยิบระยับท้ายเลื่อน -->
            <g class="stardust-twinkle">
                <polygon points="24,66 26,71 31,72 27,75 28,80 24,77 20,80 21,75 17,72 22,71" fill="#fde047"/>
                <circle cx="44" cy="60" r="2.2" fill="#fef08a"/>
                <circle cx="56" cy="94" r="2.5" fill="#f59e0b"/>
                <polygon points="72,54 73.5,58 78,58.5 74.5,61 75.5,65 72,62.5 68.5,65 69.5,61 66,58.5 70.5,58" fill="#fef9c3"/>
                <circle cx="88" cy="98" r="1.8" fill="#fde047"/>
            </g>

            <!-- ================= เลื่อนซานต้า & ซานตาคลอส ================= -->
            <g transform="translate(86, 18)">
                <!-- ถุงของขวัญใบใหญ่สีเขียวสน + กล่องของขวัญ -->
                <path d="M22 52 C14 34, 30 22, 46 28 C58 32, 58 48, 50 56 Z" fill="#064e3b" stroke="#34d399" stroke-width="1.1"/>
                <path d="M28 29 Q38 35 46 28" stroke="#fbbf24" stroke-width="1.8" fill="none"/>
                <!-- กล่องของขวัญสีทองโผล่จากถุง -->
                <rect x="26" y="20" width="12" height="11" rx="1.5" fill="#b45309" stroke="#fde047" stroke-width="0.9" transform="rotate(-12 26 20)"/>
                <line x1="31" y1="19" x2="33" y2="30" stroke="#fef08a" stroke-width="1.2"/>

                <!-- ตัวซานตาคลอส -->
                <!-- เสื้อคลุมแดงเข้ม -->
                <path d="M52 54 C50 38, 60 30, 72 32 C82 34, 86 44, 82 54 Z" fill="#7f1d1d" stroke="#fca5a5" stroke-width="0.6"/>
                <!-- เข็มขัดดำหัวเข็มขัดทอง -->
                <path d="M52 46 Q68 49 83 45" stroke="#0f172a" stroke-width="3.5"/>
                <rect x="65" y="44" width="6" height="5" rx="1" stroke="#fbbf24" stroke-width="1.3" fill="none"/>
                <!-- ใบหน้าซานต้า -->
                <circle cx="68" cy="24" r="6.5" fill="#fed7aa"/>
                <!-- แว่นตากลมเล็ก -->
                <circle cx="71" cy="23" r="1.6" stroke="#fbbf24" stroke-width="0.7" fill="none"/>
                <!-- เคราขาวฟู -->
                <path d="M62 25 C62 35, 76 36, 76 25 C73 27, 66 27, 62 25 Z" fill="#f8fafc"/>
                <!-- หมวกซานต้าพริ้วไปด้านหลัง -->
                <path d="M61 20 C62 10, 72 9, 75 18 C67 16, 54 14, 48 19 C52 21, 57 20, 61 20 Z" fill="#881337"/>
                <rect x="60" y="18" width="16" height="3.5" rx="1.7" fill="#f8fafc"/>
                <circle cx="47" cy="19.5" r="2.6" fill="#f8fafc"/>
                <!-- แขนซานต้าถือบังเหียน -->
                <path d="M74 36 L88 39" stroke="#7f1d1d" stroke-width="4.5" stroke-linecap="round"/>
                <circle cx="89" cy="39" r="2.6" fill="#f8fafc"/>

                <!-- โครงสร้างเลื่อน (Sleigh Chassis) -->
                <path d="M12 46 C18 46, 22 56, 36 56 L78 56 C90 56, 98 42, 106 38 L112 43 C104 56, 94 68, 76 68 L30 68 C16 68, 8 58, 6 48 Z" fill="url(#sleighBodyGrad)" stroke="url(#goldTrimGrad)" stroke-width="1.8"/>
                <!-- ลวดลายทองข้างเลื่อน -->
                <path d="M26 61 Q54 65 86 58" stroke="#fde047" stroke-width="1.2" fill="none" opacity="0.85"/>
                <!-- รางสกีสีทองโค้งด้านล่าง -->
                <path d="M8 76 L96 76 C108 76, 116 68, 114 60 C113 57, 109 57, 108 60" stroke="url(#goldTrimGrad)" stroke-width="3" stroke-linecap="round" fill="none"/>
                <line x1="34" y1="68" x2="34" y2="76" stroke="#fbbf24" stroke-width="2.4"/>
                <line x1="74" y1="68" x2="74" y2="76" stroke="#fbbf24" stroke-width="2.4"/>
            </g>

            <!-- สายบังเหียนสีทองเชื่อมจากมือซานต้าไปยังกวางทั้ง 3 ตัว -->
            <path d="M175 57 Q225 65 268 50" stroke="#fbbf24" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M268 50 Q315 58 358 44" stroke="#fbbf24" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M358 44 Q405 52 448 38" stroke="#fbbf24" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.85"/>

            <!-- ================= กวางเรนเดียร์ตัวที่ 3 (แถวหลัง) ================= -->
            <g class="reindeer-gallop-3" transform="translate(238, 22)">
                <ellipse cx="28" cy="30" rx="15" ry="7.5" fill="url(#deerBodyGrad)"/>
                <path d="M13 28 L7 24 L11 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L46 14 L53 16 L45 30 Z" fill="url(#deerBodyGrad)"/>
                <ellipse cx="51" cy="14" rx="6.5" ry="4" fill="url(#deerBodyGrad)"/>
                <path d="M47 11 L43 1 M44 6 L40 4 M50 11 L52 1 M51 5 L55 3" stroke="#fcd34d" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M18 35 L9 47 M23 36 L18 49 M35 35 L46 45 M39 33 L51 40" stroke="#451a03" stroke-width="2.5" stroke-linecap="round"/>
                <line x1="39" y1="24" x2="46" y2="28" stroke="#065f46" stroke-width="3"/>
                <circle cx="44" cy="28" r="2" fill="#fbbf24"/>
            </g>

            <!-- ================= กวางเรนเดียร์ตัวที่ 2 (แถวกลาง) ================= -->
            <g class="reindeer-gallop-2" transform="translate(328, 16)">
                <ellipse cx="28" cy="30" rx="15.5" ry="7.8" fill="url(#deerBodyGrad)"/>
                <path d="M13 28 L7 24 L11 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L46 14 L53 16 L45 30 Z" fill="url(#deerBodyGrad)"/>
                <ellipse cx="51" cy="14" rx="6.5" ry="4" fill="url(#deerBodyGrad)"/>
                <path d="M47 11 L43 1 M44 6 L40 4 M50 11 L52 1 M51 5 L55 3" stroke="#fcd34d" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M18 35 L8 47 M23 36 L17 49 M35 35 L47 45 M39 33 L52 40" stroke="#451a03" stroke-width="2.5" stroke-linecap="round"/>
                <line x1="39" y1="24" x2="46" y2="28" stroke="#991b1b" stroke-width="3"/>
                <circle cx="44" cy="28" r="2" fill="#fbbf24"/>
            </g>

            <!-- ================= กวางเรนเดียร์ตัวนำหน้า (RUDOLPH) ================= -->
            <g class="reindeer-gallop-1" transform="translate(418, 10)">
                <ellipse cx="28" cy="30" rx="16" ry="8" fill="url(#deerBodyGrad)"/>
                <path d="M13 28 L6 24 L11 31 Z" fill="#fef3c7"/>
                <path d="M38 26 L47 13 L54 15 L45 30 Z" fill="url(#deerBodyGrad)"/>
                <ellipse cx="52" cy="14" rx="6.8" ry="4.2" fill="url(#deerBodyGrad)"/>
                <!-- เขากวางสีทองสง่า -->
                <path d="M48 10 L44 0 M45 5 L40 3 M51 10 L54 0 M52 5 L57 3" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>
                <!-- รัศมีจมูกแดงเรืองแสง -->
                <circle cx="58.5" cy="14.5" r="9" fill="url(#rudolphNoseGlow)"/>
                <circle cx="58.5" cy="14.5" r="2.6" fill="#ef4444"/>
                <circle cx="57.8" cy="13.8" r="0.9" fill="#ffffff"/>
                <!-- ขากวางท่ากระโจน -->
                <path d="M18 35 L8 48 M23 36 L17 50 M35 35 L48 46 M39 33 L53 41" stroke="#451a03" stroke-width="2.6" stroke-linecap="round"/>
                <!-- ปลอกคอและกระดิ่งทอง -->
                <line x1="39" y1="24" x2="47" y2="28" stroke="#7f1d1d" stroke-width="3.2"/>
                <circle cx="45" cy="28.5" r="2.4" fill="#fde047"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG: สายไฟประดับด้านบน (Fairy Lights)
    // =========================================================================
    const FAIRY_LIGHTS_SVG = `
        <svg viewBox="0 0 1200 32" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,2 Q150,24 300,4 Q450,24 600,4 Q750,24 900,4 Q1050,24 1200,2" stroke="#1e293b" stroke-width="1.6" fill="none" opacity="0.65"/>
            <!-- หลอดไฟประดับสลับสี -->
            <g class="bulb-glow-gold"><rect x="72" y="9" width="4" height="4" fill="#334155"/><ellipse cx="74" cy="17" rx="3.2" ry="5.5" fill="#fbbf24"/></g>
            <g class="bulb-glow-crimson"><rect x="148" y="13" width="4" height="4" fill="#334155"/><ellipse cx="150" cy="21" rx="3.2" ry="5.5" fill="#be123c"/></g>
            <g class="bulb-glow-emerald"><rect x="224" y="9" width="4" height="4" fill="#334155"/><ellipse cx="226" cy="17" rx="3.2" ry="5.5" fill="#059669"/></g>
            <g class="bulb-glow-ice"><rect x="372" y="9" width="4" height="4" fill="#334155"/><ellipse cx="374" cy="17" rx="3.2" ry="5.5" fill="#38bdf8"/></g>
            <g class="bulb-glow-gold"><rect x="448" y="13" width="4" height="4" fill="#334155"/><ellipse cx="450" cy="21" rx="3.2" ry="5.5" fill="#fbbf24"/></g>
            <g class="bulb-glow-crimson"><rect x="524" y="9" width="4" height="4" fill="#334155"/><ellipse cx="526" cy="17" rx="3.2" ry="5.5" fill="#be123c"/></g>
            <g class="bulb-glow-emerald"><rect x="672" y="9" width="4" height="4" fill="#334155"/><ellipse cx="674" cy="17" rx="3.2" ry="5.5" fill="#059669"/></g>
            <g class="bulb-glow-ice"><rect x="748" y="13" width="4" height="4" fill="#334155"/><ellipse cx="750" cy="21" rx="3.2" ry="5.5" fill="#38bdf8"/></g>
            <g class="bulb-glow-gold"><rect x="824" y="9" width="4" height="4" fill="#334155"/><ellipse cx="826" cy="17" rx="3.2" ry="5.5" fill="#fbbf24"/></g>
            <g class="bulb-glow-crimson"><rect x="972" y="9" width="4" height="4" fill="#334155"/><ellipse cx="974" cy="17" rx="3.2" ry="5.5" fill="#be123c"/></g>
            <g class="bulb-glow-emerald"><rect x="1048" y="13" width="4" height="4" fill="#334155"/><ellipse cx="1050" cy="21" rx="3.2" ry="5.5" fill="#059669"/></g>
            <g class="bulb-glow-ice"><rect x="1124" y="9" width="4" height="4" fill="#334155"/><ellipse cx="1126" cy="17" rx="3.2" ry="5.5" fill="#38bdf8"/></g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG: กิ่งสนฮอลลี่และลูกบอลประดับมุมจอด้านล่าง
    // =========================================================================
    const CORNER_PINE_ORNAMENT_SVG = `
        <svg viewBox="0 0 150 120" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <!-- กิ่งสนสีเขียวเข้ม -->
            <path d="M0 120 Q35 72 95 62 Q52 92 22 120 Z" fill="#064e3b"/>
            <path d="M0 95 Q28 45 78 32 Q42 64 12 105 Z" fill="#047857"/>
            <path d="M0 120 Q55 96 125 98 Q74 114 35 120 Z" fill="#022c22"/>
            <!-- ผลเบอร์รี่ฮอลลี่สีแดงเข้ม -->
            <circle cx="38" cy="76" r="4" fill="#991b1b"/>
            <circle cx="45" cy="72" r="3.5" fill="#be123c"/>
            <circle cx="43" cy="80" r="3.5" fill="#7f1d1d"/>
            <!-- ลูกบอลประดับสีทองแกว่งไกว -->
            <g class="ornament-swing" style="transform-origin: 76px 64px;">
                <line x1="76" y1="64" x2="76" y2="75" stroke="#fde047" stroke-width="1.2"/>
                <rect x="73.5" y="74" width="5" height="3" rx="1" fill="#fbbf24"/>
                <circle cx="76" cy="85" r="8.5" fill="#881337" stroke="#fbbf24" stroke-width="1"/>
                <path d="M68 85 Q76 89 84 85" stroke="#fde047" stroke-width="1" fill="none"/>
            </g>
            <!-- ลูกบอลทองลูกเล็ก -->
            <g class="ornament-swing" style="transform-origin: 54px 42px; animation-delay: 0.8s;">
                <line x1="54" y1="42" x2="54" y2="50" stroke="#fde047" stroke-width="1"/>
                <circle cx="54" cy="56" r="6" fill="#d97706" stroke="#fef08a" stroke-width="0.8"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // HTML5 CANVAS: ระบบหิมะตก + กองหิมะสะสมด้านล่างหน้าจอ (Snow Accumulation)
    // =========================================================================
    function startSnowAndPileEngine(canvas) {
        const ctx = canvas.getContext('2d');
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        // อาเรย์เก็บความสูงของกองหิมะตามแนวแกน X (แบ่งเป็นคอลัมน์ละ 4px เพื่อความเนียน)
        const colStep = 4;
        let numCols = Math.ceil(width / colStep) + 2;
        let snowPile = new Float32Array(numCols);

        // เริ่มต้นให้มีเนินหิมะบาง ๆ ประมาณ 6-12px ดูสวยงามทันที
        for (let i = 0; i < numCols; i++) {
            snowPile[i] = 7 + Math.sin(i * 0.08) * 3.5 + Math.cos(i * 0.03) * 2.5;
        }

        const maxPileHeight = 36; // จำกัดความสูงสูงสุดไม่ให้บังปุ่มด้านล่าง

        function resetCanvasSize() {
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
        }

        snowResizeHandler = resetCanvasSize;
        window.addEventListener('resize', snowResizeHandler);

        // สร้างเม็ดหิมะ (ผสมทั้งแบบเกล็ดคริสตัลและละอองหิมะกลมฟุ้ง)
        const baseCount = width < 640 ? 55 : 110;
        const flakes = [];

        function createFlake(startTop = false) {
            return {
                x: Math.random() * width,
                y: startTop ? -10 - Math.random() * 40 : Math.random() * height,
                radius: Math.random() * 2.8 + 1.4,
                speedY: Math.random() * 1.1 + 0.55,
                driftX: (Math.random() - 0.5) * 0.6,
                swingAngle: Math.random() * Math.PI * 2,
                swingSpeed: Math.random() * 0.025 + 0.01,
                opacity: Math.random() * 0.55 + 0.35,
                isCrystal: Math.random() > 0.72
            };
        }

        for (let i = 0; i < baseCount; i++) {
            flakes.push(createFlake(false));
        }

        // ฟังก์ชันเกลี่ยกองหิมะให้โค้งมนเป็นธรรมชาติ (Snow Smoothing)
        function smoothSnowPile() {
            for (let i = 1; i < numCols - 1; i++) {
                const avg = (snowPile[i - 1] + snowPile[i] * 2 + snowPile[i + 1]) / 4;
                snowPile[i] = avg;
                // ค่อย ๆ ละลายเล็กน้อยเมื่อสูงใกล้เพดานสูงสุด
                if (snowPile[i] > maxPileHeight) {
                    snowPile[i] -= 0.02;
                }
            }
        }

        function drawCrystalFlake(x, y, r, alpha) {
            ctx.save();
            ctx.translate(x, y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = 1.1;
            const arm = r * 1.65;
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

            // ปรับจำนวนเม็ดหิมะตามโหมดพายุหิมะ
            const targetFlakeCount = isStormMode ? baseCount * 2 : baseCount;
            while (flakes.length < targetFlakeCount) flakes.push(createFlake(true));
            if (flakes.length > targetFlakeCount) flakes.pop();

            // 1. วาดและอัปเดตเม็ดหิมะ
            for (let i = 0; i < flakes.length; i++) {
                const f = flakes[i];
                f.swingAngle += f.swingSpeed;
                const windBoost = isStormMode ? 1.8 : 0;
                f.x += Math.sin(f.swingAngle) * 0.65 + f.driftX + windBoost;
                f.y += f.speedY * (isStormMode ? 1.75 : 1);

                if (f.x > width + 10) f.x = -10;
                if (f.x < -10) f.x = width + 10;

                const colIdx = Math.max(0, Math.min(numCols - 1, Math.floor(f.x / colStep)));
                const groundY = height - snowPile[colIdx];

                // เมื่อหิมะตกกระทบถึงพื้นด้านล่าง -> เพิ่มความสูงกองหิมะตรงจุดนั้น!
                if (f.y >= groundY) {
                    if (snowPile[colIdx] < maxPileHeight) {
                        const deposit = f.radius * 0.22;
                        snowPile[colIdx] += deposit;
                        if (colIdx > 0) snowPile[colIdx - 1] += deposit * 0.6;
                        if (colIdx < numCols - 1) snowPile[colIdx + 1] += deposit * 0.6;
                    }
                    // รีเซ็ตเม็ดหิมะกลับไปด้านบน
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

            // เกลี่ยเนินหิมะให้นุ่มเนียน
            smoothSnowPile();

            // 2. วาดกองหิมะที่ทับถมอยู่ด้านล่างหน้าจอ
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(0, height);
            for (let i = 0; i < numCols; i++) {
                const px = i * colStep;
                const py = height - snowPile[i];
                ctx.lineTo(px, py);
            }
            ctx.lineTo(width, height);
            ctx.closePath();

            const pileGradient = ctx.createLinearGradient(0, height - maxPileHeight, 0, height);
            pileGradient.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
            pileGradient.addColorStop(0.55, 'rgba(241, 245, 249, 0.92)');
            pileGradient.addColorStop(1, 'rgba(224, 242, 254, 0.96)');

            ctx.shadowColor = 'rgba(14, 165, 233, 0.25)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = -2;
            ctx.fillStyle = pileGradient;
            ctx.fill();
            ctx.restore();

            snowAnimationFrameId = requestAnimationFrame(animate);
        }

        animate();

        // คืนฟังก์ชันสำหรับกดปุ่มเรียกพายุหิมะ / เติมหิมะ
        return {
            triggerBlizzard: () => {
                isStormMode = true;
                setTimeout(() => { isStormMode = false; }, 5500);
            },
            clearPile: () => {
                for (let i = 0; i < numCols; i++) {
                    snowPile[i] = 6 + Math.sin(i * 0.08) * 2.5;
                }
            }
        };
    }

    function createFestiveStage() {
        if (document.getElementById('festive-stage-container')) return;

        const container = document.createElement('div');
        container.id = 'festive-stage-container';

        // 1. Canvas หิมะตกและกองหิมะด้านล่าง
        const canvas = document.createElement('canvas');
        canvas.id = 'festive-snow-canvas';
        container.appendChild(canvas);

        // 2. สายไฟประดับด้านบน
        const fairyLights = document.createElement('div');
        fairyLights.className = 'festive-fairy-lights';
        fairyLights.innerHTML = FAIRY_LIGHTS_SVG;
        container.appendChild(fairyLights);

        // 3. ของตกแต่งมุมล่างซ้ายและขวา
        const cornerLeft = document.createElement('div');
        cornerLeft.className = 'festive-corner-left';
        cornerLeft.innerHTML = CORNER_PINE_ORNAMENT_SVG;
        container.appendChild(cornerLeft);

        const cornerRight = document.createElement('div');
        cornerRight.className = 'festive-corner-right';
        cornerRight.innerHTML = CORNER_PINE_ORNAMENT_SVG;
        container.appendChild(cornerRight);

        // 4. ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้าบินผ่าน
        const sleighEl = document.createElement('div');
        sleighEl.id = 'festive-santa-sleigh';
        sleighEl.className = 'reindeer-sleigh-flight';
        sleighEl.innerHTML = CINEMATIC_SANTA_SLEIGH_SVG;
        container.appendChild(sleighEl);

        document.body.appendChild(container);

        const snowController = startSnowAndPileEngine(canvas);

        // 5. สร้างปุ่มควบคุมเอฟเฟกต์ขนาดกะทัดรัดมุมขวาล่าง (ไม่มีอิโมจิ ใช้ FontAwesome / Vector)
        const dock = document.createElement('div');
        dock.id = 'festive-control-dock';
        dock.innerHTML = `
            <button type="button" id="btnSummonSanta" class="festive-dock-btn px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5" title="เรียกขบวนซานต้าบินผ่าน">
                <i class="fas fa-sleigh text-amber-300"></i>
                <span class="hidden sm:inline">เรียกซานต้า</span>
            </button>
            <button type="button" id="btnSnowStorm" class="festive-dock-btn px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5" title="โปรยหิมะเพิ่ม">
                <i class="fas fa-snowflake text-sky-300"></i>
                <span class="hidden sm:inline">โปรยหิมะ</span>
            </button>
            <button type="button" id="btnToggleFx" class="festive-dock-btn w-7 h-7 rounded-xl text-[10px] font-bold flex items-center justify-center" title="ซ่อน/แสดงเอฟเฟกต์">
                <i class="fas fa-eye-slash"></i>
            </button>
        `;
        document.body.appendChild(dock);

        // Event ปุ่มเรียกซานต้า
        document.getElementById('btnSummonSanta').addEventListener('click', () => {
            const el = document.getElementById('festive-santa-sleigh');
            if (!el) return;
            el.classList.remove('fast-summon');
            void el.offsetWidth; // Force reflow
            el.classList.add('fast-summon');
            setTimeout(() => {
                el.classList.remove('fast-summon');
            }, 9100);
        });

        // Event ปุ่มโปรยหิมะ
        document.getElementById('btnSnowStorm').addEventListener('click', () => {
            if (snowController) snowController.triggerBlizzard();
        });

        // Event ปุ่มซ่อน/แสดงเอฟเฟกต์ (เผื่อนักเรียนอยากปิดชั่วคราวตอนสอบ)
        let fxHidden = false;
        document.getElementById('btnToggleFx').addEventListener('click', (e) => {
            fxHidden = !fxHidden;
            container.style.display = fxHidden ? 'none' : 'block';
            e.currentTarget.innerHTML = fxHidden ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
            e.currentTarget.title = fxHidden ? 'แสดงเอฟเฟกต์เทศกาล' : 'ซ่อนเอฟเฟกต์เทศกาล';
        });
    }

    function removeFestiveStage() {
        if (snowAnimationFrameId) {
            cancelAnimationFrame(snowAnimationFrameId);
            snowAnimationFrameId = null;
        }
        if (snowResizeHandler) {
            window.removeEventListener('resize', snowResizeHandler);
            snowResizeHandler = null;
        }
        const container = document.getElementById('festive-stage-container');
        if (container) container.remove();
        const dock = document.getElementById('festive-control-dock');
        if (dock) dock.remove();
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
