// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (Organic & Bouncy Edition - No Emoji)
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
           2. FESTIVE STAGE (Canvas Physics, Bouncy Snowman & Sleigh)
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

        /* ตุ๊กตาหิมะดึ๋งดั๋งมุมซ้ายล่าง */
        .festive-snowman-wrapper {
            position: fixed;
            bottom: 8px;
            left: 18px;
            width: 105px;
            height: 120px;
            pointer-events: none;
            z-index: 9999;
            transform-origin: bottom center;
            animation: snowmanSquashBounce 3.6s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
        }
        @media (max-width: 640px) {
            .festive-snowman-wrapper {
                width: 76px;
                height: 88px;
                left: 8px;
                bottom: 6px;
            }
        }
        @keyframes snowmanSquashBounce {
            0%, 100% { transform: translateY(0) scale(1, 1) rotate(-2deg); }
            25% { transform: translateY(2px) scale(1.05, 0.95) rotate(0deg); }
            50% { transform: translateY(-7px) scale(0.96, 1.04) rotate(3deg); }
            75% { transform: translateY(1px) scale(1.03, 0.97) rotate(-1deg); }
        }
        .snowman-wave-arm {
            transform-origin: 68px 66px;
            animation: snowmanWave 1.8s ease-in-out infinite alternate;
        }
        @keyframes snowmanWave {
            0% { transform: rotate(-12deg); }
            100% { transform: rotate(18deg); }
        }
        .snowman-scarf-tail {
            transform-origin: 42px 52px;
            animation: scarfFlutter 2.2s ease-in-out infinite alternate;
        }
        @keyframes scarfFlutter {
            0% { transform: rotate(-4deg) skewX(-3deg); }
            100% { transform: rotate(6deg) skewX(4deg); }
        }

        /* ของตกแต่งกิ่งสนและลูกบอลมุมขวาล่าง */
        .festive-corner-right {
            position: fixed;
            bottom: 0;
            right: -6px;
            width: 125px;
            height: 100px;
            pointer-events: none;
            z-index: 9999;
            transform: scaleX(-1);
        }
        @media (max-width: 640px) {
            .festive-corner-right {
                width: 82px;
                height: 68px;
                opacity: 0.85;
            }
        }
        .ornament-swing {
            transform-origin: top center;
            animation: ornamentSwing 3.4s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite alternate;
        }
        @keyframes ornamentSwing {
            0% { transform: rotate(-7deg); }
            100% { transform: rotate(7deg); }
        }

        /* ขบวนกวางเรนเดียร์และเลื่อนซานต้า (ตำแหน่งควบคุมผ่าน JS Trajectory Engine) */
        #festive-santa-sleigh {
            position: fixed;
            top: 0;
            left: 0;
            width: 440px;
            height: 115px;
            pointer-events: none;
            z-index: 9999;
            will-change: transform, opacity;
            filter: drop-shadow(0 12px 20px rgba(15, 23, 42, 0.35));
            opacity: 0;
        }
        @media (max-width: 640px) {
            #festive-santa-sleigh {
                width: 290px;
                height: 76px;
            }
        }

        /* อนิเมชันขากวางและตัวกวางกระโจนเป็นธรรมชาติ (ไม่แข็งทื่อ) */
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
            0% { transform: translateY(2px) rotate(-4deg); }
            100% { transform: translateY(-6px) rotate(4deg); }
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
            0% { transform: rotate(22deg); }
            100% { transform: rotate(-28deg); }
        }
        @keyframes backLegKick {
            0% { transform: rotate(-24deg); }
            100% { transform: rotate(26deg); }
        }

        /* ซานต้าโยกตัวตามจังหวะเลื่อน */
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
    // CUSTOM VECTOR SVG 1: ขบวนซานต้า & กวางเรนเดียร์ (งานวาดละเอียด มีมิติ)
    // =========================================================================
    const ARTISTIC_SANTA_SLEIGH_SVG = `
        <svg viewBox="0 0 560 135" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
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

            <!-- หางแสงเวทมนตร์พริ้วไหวท้ายเลื่อน -->
            <path d="M2 92 Q58 76 116 90 L116 99 Q58 88 2 102 Z" fill="url(#auroraTrail)"/>
            <path d="M16 76 Q66 64 114 76" stroke="#fde047" stroke-width="1.3" stroke-dasharray="5 5" opacity="0.7"/>

            <g class="stardust-twinkle">
                <polygon points="22,68 24,73 29,74 25,77 26,82 22,79 18,82 19,77 15,74 20,73" fill="#fde047"/>
                <circle cx="44" cy="60" r="2.2" fill="#fef08a"/>
                <circle cx="58" cy="102" r="2.4" fill="#f59e0b"/>
                <polygon points="76,56 77.5,60 82,60.5 78.5,63 79.5,67 76,64.5 72.5,67 73.5,63 70,60.5 74.5,60" fill="#fef9c3"/>
            </g>

            <!-- ================= เลื่อนซานต้า & ซานตาคลอส ================= -->
            <g transform="translate(86, 18)">
                <!-- ถุงของขวัญใบโตสีเขียวมรกตเข้ม + กล่องของขวัญ -->
                <path d="M20 56 C10 36, 28 20, 48 27 C62 32, 62 50, 52 60 Z" fill="#064e3b" stroke="#34d399" stroke-width="1"/>
                <path d="M26 28 Q38 35 48 27" stroke="#fbbf24" stroke-width="2" fill="none"/>
                <!-- กล่องของขวัญสีทองและแดงโผล่พ้นปากถุง -->
                <g transform="rotate(-14 28 22)">
                    <rect x="22" y="16" width="14" height="13" rx="2" fill="#b45309" stroke="#fde047" stroke-width="1"/>
                    <line x1="29" y1="16" x2="29" y2="29" stroke="#fef08a" stroke-width="1.6"/>
                    <line x1="22" y1="22" x2="36" y2="22" stroke="#fef08a" stroke-width="1.6"/>
                </g>
                <g transform="rotate(10 42 20)">
                    <rect x="37" y="14" width="12" height="11" rx="2" fill="#991b1b" stroke="#fca5a5" stroke-width="0.9"/>
                    <line x1="43" y1="14" x2="43" y2="25" stroke="#fde047" stroke-width="1.4"/>
                </g>

                <!-- ตัวซานตาคลอส (ขยับโยกเบา ๆ) -->
                <g class="santa-bounce-motion">
                    <!-- ชุดคลุมแดงเบอร์กันดี + ขอบขนเฟอร์ขาว -->
                    <path d="M52 58 C50 38, 61 29, 75 31 C86 33, 90 45, 85 58 Z" fill="#881337" stroke="#fda4af" stroke-width="0.7"/>
                    <path d="M68 32 L68 58" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round"/>
                    <!-- เข็มขัดหนังสีดำหัวเข็มขัดทอง -->
                    <path d="M52 48 Q69 52 86 47" stroke="#0f172a" stroke-width="4"/>
                    <rect x="65" y="45.5" width="7" height="6" rx="1.2" stroke="#fbbf24" stroke-width="1.5" fill="#1e293b"/>
                    <!-- ศีรษะและแก้มแดงระเรื่อ -->
                    <circle cx="70" cy="23" r="7.2" fill="#fed7aa"/>
                    <circle cx="73.5" cy="24" r="1.6" fill="#fb7185" opacity="0.65"/>
                    <!-- แว่นตากลมสีทอง -->
                    <circle cx="73" cy="21.5" r="1.8" stroke="#fbbf24" stroke-width="0.85" fill="rgba(255,255,255,0.25)"/>
                    <!-- เคราขาวฟูนุ่มเป็นลอน -->
                    <path d="M62 24 C61 36, 79 38, 79 24 C76 27, 66 27, 62 24 Z" fill="#ffffff"/>
                    <path d="M64 26 Q70 33 77 26" stroke="#e2e8f0" stroke-width="1" fill="none"/>
                    <!-- หมวกซานต้าพริ้วไปด้านหลัง -->
                    <path d="M62 18 C63 8, 74 7, 78 16 C69 14, 53 12, 46 18 C51 20, 57 19, 62 18 Z" fill="#9f1239"/>
                    <rect x="61" y="16.5" width="18" height="4" rx="2" fill="#ffffff"/>
                    <circle cx="45" cy="18.5" r="3" fill="#ffffff"/>
                    <!-- แขนซานต้ายกถือบังเหียน -->
                    <path d="M77 37 Q86 35 93 40" stroke="#881337" stroke-width="5" stroke-linecap="round" fill="none"/>
                    <circle cx="94" cy="40" r="3" fill="#ffffff"/>
                </g>

                <!-- ตัวเลื่อนซานต้าทรงคลาสสิก (Sleigh Body) -->
                <path d="M16 48 L96 48 L88 64 L24 64 Z" fill="url(#sleighInnerVelvet)"/>
                <path d="M10 46 C18 46, 22 58, 38 58 L82 58 C95 58, 104 41, 113 36 L120 42 C111 58, 99 72, 80 72 L30 72 C14 72, 6 60, 4 49 Z" fill="url(#sleighRichRed)" stroke="url(#luxuryGold)" stroke-width="2"/>
                <!-- ลวดลายเถาวัลย์ทองข้างเลื่อน -->
                <path d="M24 64 Q46 69 68 62 T102 52" stroke="#fde047" stroke-width="1.4" fill="none" opacity="0.9"/>
                <!-- รางสกีทองโค้งสง่า -->
                <path d="M6 82 L102 82 C115 82, 124 73, 122 63 C121 59, 116 59, 115 63" stroke="url(#luxuryGold)" stroke-width="3.4" stroke-linecap="round" fill="none"/>
                <path d="M34 72 L31 82 M76 72 L79 82" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>
            </g>

            <!-- สายบังเหียนทองโค้งเชื่อมซานต้ากับกวางทั้ง 3 ตัว -->
            <path d="M180 58 Q232 68 278 52" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M278 52 Q328 62 374 46" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M374 46 Q424 56 470 40" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85"/>

            <!-- ================= กวางเรนเดียร์ตัวที่ 3 (แถวหลัง) ================= -->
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

            <!-- ================= กวางเรนเดียร์ตัวที่ 2 (แถวกลาง) ================= -->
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

            <!-- ================= กวางเรนเดียร์ตัวนำหน้า (RUDOLPH) ================= -->
            <g class="reindeer-body-1" transform="translate(440, 10)">
                <ellipse cx="28" cy="30" rx="17" ry="8.5" fill="url(#reindeerCoat)"/>
                <ellipse cx="27" cy="33.5" rx="12" ry="4.5" fill="#d97706" opacity="0.5"/>
                <path d="M11 28 L4 23 L9 31 Z" fill="#fef3c7"/>
                <path d="M39 26 L48 12 L56 14 L46 30 Z" fill="url(#reindeerCoat)"/>
                <ellipse cx="53" cy="14" rx="7.4" ry="4.8" fill="url(#reindeerCoat)"/>
                <circle cx="54.5" cy="12.8" r="1.2" fill="#0f172a"/>
                <!-- เขากวางสีทองอร่าม -->
                <path d="M49 10 L44 -1 M46 5 L40 3 M52 10 L55 -1 M53 5 L59 3" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>
                <!-- จมูกแดงเรืองแสง -->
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
    // CUSTOM VECTOR SVG 2: ตุ๊กตาหิมะดึ๋งดั๋ง (Bouncy Snowman - No Emoji)
    // =========================================================================
    const BOUNCY_SNOWMAN_SVG = `
        <svg viewBox="0 0 120 135" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="snowBallGrad" cx="38%" cy="32%" r="65%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="70%" stop-color="#f1f5f9"/>
                    <stop offset="100%" stop-color="#cbd5e1"/>
                </radialGradient>
            </defs>

            <!-- เงาใต้ตัวตุ๊กตาหิมะ -->
            <ellipse cx="56" cy="126" rx="32" ry="6" fill="rgba(15, 23, 42, 0.16)"/>

            <!-- แขนกิ่งไม้ซ้าย -->
            <path d="M34 72 L14 58 M21 63 L15 52 M24 65 L14 67" stroke="#78350f" stroke-width="2.8" stroke-linecap="round"/>
            <!-- แขนกิ่งไม้ขวา (โบกมือทักทาย) -->
            <g class="snowman-wave-arm">
                <path d="M76 72 L98 54 M88 62 L92 49 M91 60 L102 60" stroke="#78350f" stroke-width="2.8" stroke-linecap="round"/>
            </g>

            <!-- ลำตัวส่วนล่าง -->
            <circle cx="56" cy="98" r="27" fill="url(#snowBallGrad)" stroke="#e2e8f0" stroke-width="1"/>
            <!-- ลำตัวส่วนกลาง -->
            <circle cx="56" cy="67" r="20" fill="url(#snowBallGrad)" stroke="#e2e8f0" stroke-width="1"/>
            <!-- กระดุมถ่านหิน -->
            <circle cx="56" cy="61" r="2.3" fill="#1e293b"/>
            <circle cx="56" cy="70" r="2.3" fill="#1e293b"/>
            <circle cx="56" cy="79" r="2.3" fill="#1e293b"/>

            <!-- ผ้าพันคอสีแดงเบอร์กันดี + ปลายผ้าพริ้ว -->
            <g class="snowman-scarf-tail">
                <path d="M40 50 L31 68 L39 70 L46 53 Z" fill="#991b1b"/>
                <line x1="32" y1="67" x2="31" y2="71" stroke="#fde047" stroke-width="1.2"/>
                <line x1="36" y1="68" x2="35" y2="72" stroke="#fde047" stroke-width="1.2"/>
            </g>
            <rect x="38" y="46" width="36" height="7.5" rx="3.7" fill="#be123c" stroke="#fda4af" stroke-width="0.6"/>
            <line x1="45" y1="46" x2="45" y2="53.5" stroke="#fde047" stroke-width="1.3"/>
            <line x1="65" y1="46" x2="65" y2="53.5" stroke="#fde047" stroke-width="1.3"/>

            <!-- ส่วนหัว -->
            <circle cx="56" cy="34" r="15.5" fill="url(#snowBallGrad)" stroke="#e2e8f0" stroke-width="1"/>
            <!-- ดวงตาและแก้มชมพู -->
            <circle cx="51" cy="30" r="2" fill="#0f172a"/>
            <circle cx="51.6" cy="29.4" r="0.6" fill="#ffffff"/>
            <circle cx="62" cy="30" r="2" fill="#0f172a"/>
            <circle cx="62.6" cy="29.4" r="0.6" fill="#ffffff"/>
            <circle cx="47" cy="35" r="2.2" fill="#fb7185" opacity="0.55"/>
            <circle cx="66" cy="35" r="2.2" fill="#fb7185" opacity="0.55"/>
            <!-- จมูกแครอท -->
            <polygon points="56,32 69,34.5 56,36.5" fill="#f97316"/>
            <!-- รอยยิ้มจุดถ่านหิน -->
            <circle cx="51" cy="40" r="1.1" fill="#1e293b"/>
            <circle cx="54.5" cy="41.5" r="1.1" fill="#1e293b"/>
            <circle cx="58.5" cy="41.5" r="1.1" fill="#1e293b"/>
            <circle cx="62" cy="40" r="1.1" fill="#1e293b"/>

            <!-- หมวกทรงสูงสีดำคาดแถบแดงทอง -->
            <g transform="rotate(-6 56 18)">
                <ellipse cx="56" cy="20" rx="18" ry="4" fill="#1e293b"/>
                <rect x="44" y="4" width="24" height="16" rx="2" fill="#0f172a"/>
                <rect x="44" y="15" width="24" height="3.5" fill="#be123c"/>
                <circle cx="63" cy="16.5" r="2.2" fill="#fbbf24"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // CUSTOM VECTOR SVG 3: สายไฟประดับด้านบน (Fairy Lights)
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
    // CUSTOM VECTOR SVG 4: กิ่งสนฮอลลี่และลูกบอลประดับมุมขวาล่าง
    // =========================================================================
    const CORNER_PINE_ORNAMENT_SVG = `
        <svg viewBox="0 0 150 120" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 120 Q35 72 95 62 Q52 92 22 120 Z" fill="#064e3b"/>
            <path d="M0 95 Q28 45 78 32 Q42 64 12 105 Z" fill="#047857"/>
            <path d="M0 120 Q55 96 125 98 Q74 114 35 120 Z" fill="#022c22"/>
            <circle cx="38" cy="76" r="4" fill="#991b1b"/>
            <circle cx="45" cy="72" r="3.5" fill="#be123c"/>
            <circle cx="43" cy="80" r="3.5" fill="#7f1d1d"/>
            <g class="ornament-swing" style="transform-origin: 76px 64px;">
                <line x1="76" y1="64" x2="76" y2="75" stroke="#fde047" stroke-width="1.2"/>
                <rect x="73.5" y="74" width="5" height="3" rx="1" fill="#fbbf24"/>
                <circle cx="76" cy="85" r="8.5" fill="#881337" stroke="#fbbf24" stroke-width="1"/>
                <path d="M68 85 Q76 89 84 85" stroke="#fde047" stroke-width="1" fill="none"/>
            </g>
            <g class="ornament-swing" style="transform-origin: 54px 42px; animation-delay: 0.8s;">
                <line x1="54" y1="42" x2="54" y2="50" stroke="#fde047" stroke-width="1"/>
                <circle cx="54" cy="56" r="6" fill="#d97706" stroke="#fef08a" stroke-width="0.8"/>
            </g>
        </svg>
    `;

    // =========================================================================
    // HTML5 CANVAS + TRAJECTORY PHYSICS ENGINE
    // 1. หิมะตกแบบนุ่มนวล (ปริมาณพอดี ไม่รกจอ) + กองหิมะสะสมด้านล่าง
    // 2. เส้นทางซานต้าบินแบบสุ่มหลายระดับ (โฉบเฉี่ยว/โค้งคลื่น/เฉียงขึ้นลง)
    // 3. กล่องของขวัญหล่นจากเลื่อนซานต้า + เด้งดึ๋งบนกองหิมะ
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
            snowPile[i] = 6 + Math.sin(i * 0.07) * 2.8 + Math.cos(i * 0.03) * 2;
        }
        const maxPileHeight = 28; // เนินหิมะกำลังน่ารัก ไม่สูงบังปุ่ม

        resizeHandler = () => {
            const oldPile = snowPile;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
            const nextCols = Math.ceil(width / colStep) + 2;
            const nextPile = new Float32Array(nextCols);
            for (let i = 0; i < nextCols; i++) {
                nextPile[i] = oldPile[i] !== undefined ? oldPile[i] : 7;
            }
            numCols = nextCols;
            snowPile = nextPile;
        };
        window.addEventListener('resize', resizeHandler);

        // --- B. เกล็ดหิมะ (ปรับจำนวนให้เบาลง สบายตา ไม่รกจอ) ---
        const flakeCount = width < 640 ? 28 : 52;
        const flakes = [];

        function createFlake(startTop = false) {
            return {
                x: Math.random() * width,
                y: startTop ? -10 - Math.random() * 50 : Math.random() * height,
                radius: Math.random() * 2.2 + 1.2,
                speedY: Math.random() * 0.75 + 0.4,
                driftX: (Math.random() - 0.5) * 0.45,
                swingAngle: Math.random() * Math.PI * 2,
                swingSpeed: Math.random() * 0.02 + 0.008,
                opacity: Math.random() * 0.5 + 0.3,
                isCrystal: Math.random() > 0.78
            };
        }
        for (let i = 0; i < flakeCount; i++) flakes.push(createFlake(false));

        // --- C. กล่องของขวัญหล่นจากเลื่อนและกระเด้ง (Bouncing Gift Boxes) ---
        const giftPalettes = [
            { box: '#991b1b', ribbon: '#fde047' }, // แดงเข้ม-โบว์ทอง
            { box: '#065f46', ribbon: '#fbbf24' }, // เขียวมรกต-โบว์ทอง
            { box: '#b45309', ribbon: '#ffffff' }, // ทองอำพัน-โบว์ขาว
            { box: '#1e3a8a', ribbon: '#fde047' }  // น้ำเงินรอยัล-โบว์ทอง
        ];
        const fallingGifts = [];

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

        function drawGiftBox(g) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, g.life);
            ctx.translate(g.x, g.y);
            ctx.rotate(g.angle);

            const s = g.size;
            const half = s / 2;

            // เงาอ่อน ๆ
            ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
            ctx.shadowBlur = 6;
            ctx.shadowOffsetY = 3;

            // ตัวกล่อง
            ctx.fillStyle = g.palette.box;
            ctx.beginPath();
            ctx.roundRect(-half, -half, s, s, 3);
            ctx.fill();

            // ฝาปิดกล่องด้านบน
            ctx.fillRect(-half - 1.5, -half - 2, s + 3, 4.5);

            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;

            // ริบบิ้นแนวตั้งและแนวนอน
            ctx.fillStyle = g.palette.ribbon;
            ctx.fillRect(-2, -half - 2, 4, s + 2);
            ctx.fillRect(-half, -2, s, 3.5);

            // โบว์ด้านบน
            ctx.beginPath();
            ctx.ellipse(-3.5, -half - 4, 4, 2.2, -0.4, 0, Math.PI * 2);
            ctx.ellipse(3.5, -half - 4, 4, 2.2, 0.4, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }

        // --- D. ระบบควบคุมการบินของซานต้า (Multi-Path Dynamic Flight) ---
        let flightState = {
            active: false,
            cooldownTimer: 60, // เริ่มบินครั้งแรกหลังโหลดหน้า 1 วินาที
            progress: 0,
            duration: 950, // จำนวนเฟรมต่อ 1 รอบบิน (~15 วินาที)
            startY: 120,
            endY: 160,
            waveAmp: 35,
            waveFreq: 2.5,
            giftsDroppedInRun: 0,
            nextDropProgress: 0.3
        };

        function launchNewSleighFlight() {
            const minSafeY = 75;
            const maxSafeY = Math.max(200, height * 0.62); // บินได้ตั้งแต่ด้านบนลงมาถึงกลาง-ล่างจอ!

            // สุ่มรูปแบบเส้นทางบิน 3 สไตล์
            const pattern = Math.floor(Math.random() * 3);
            if (pattern === 0) {
                // สไตล์ 1: โฉบเฉี่ยวจากบนลงล่างกลางจอแล้วเชิดหัวขึ้น
                flightState.startY = minSafeY + Math.random() * 60;
                flightState.endY = maxSafeY * (0.75 + Math.random() * 0.25);
                flightState.waveAmp = 45;
                flightState.waveFreq = 2.2;
            } else if (pattern === 1) {
                // สไตล์ 2: บินไต่ระดับจากกลางจอขึ้นไปด้านบน
                flightState.startY = maxSafeY * (0.8 + Math.random() * 0.2);
                flightState.endY = minSafeY + Math.random() * 70;
                flightState.waveAmp = 35;
                flightState.waveFreq = 2.0;
            } else {
                // สไตล์ 3: บินสลาลมเป็นคลื่นกลางหน้าจอ
                const midY = (minSafeY + maxSafeY) * 0.5;
                flightState.startY = midY + (Math.random() - 0.5) * 80;
                flightState.endY = midY + (Math.random() - 0.5) * 80;
                flightState.waveAmp = 55;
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
                if (flightState.cooldownTimer <= 0) {
                    launchNewSleighFlight();
                }
                return;
            }

            flightState.progress += 1 / flightState.duration;
            const t = flightState.progress;

            if (t >= 1) {
                flightState.active = false;
                sleighEl.style.opacity = '0';
                // เว้นช่วง 6-10 วินาทีแล้วบินโฉบมาใหม่
                flightState.cooldownTimer = 360 + Math.floor(Math.random() * 240);
                return;
            }

            const sleighWidth = width < 640 ? 290 : 440;
            const startX = -sleighWidth - 40;
            const endX = width + 60;

            const currentX = startX + (endX - startX) * t;
            const linearY = flightState.startY + (flightState.endY - flightState.startY) * t;
            const waveY = Math.sin(t * Math.PI * flightState.waveFreq) * flightState.waveAmp;
            const currentY = linearY + waveY;

            // คำนวณมุมเอียงของเลื่อนตามทิศทางการขึ้น-ลงจริง ๆ (Pitch Angle)
            const dySlope = (flightState.endY - flightState.startY) +
                Math.cos(t * Math.PI * flightState.waveFreq) * flightState.waveAmp * Math.PI * flightState.waveFreq;
            const dxSlope = (endX - startX);
            const pitchRad = Math.atan2(dySlope, dxSlope);
            const pitchDeg = Math.max(-18, Math.min(18, (pitchRad * 180) / Math.PI));

            sleighEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(${pitchDeg}deg)`;

            // จังหวะปล่อยกล่องของขวัญจากท้ายเลื่อนซานต้า (สูงสุด 2 กล่องต่อรอบบิน)
            if (
                flightState.giftsDroppedInRun < 2 &&
                t >= flightState.nextDropProgress &&
                currentX > 80 &&
                currentX < width - 120
            ) {
                const dropX = currentX + sleighWidth * 0.24;
                const dropY = currentY + (width < 640 ? 45 : 68);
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

            // 1. อัปเดตตำแหน่งการบินของซานต้า
            updateSleighFlight();

            // 2. วาดและอัปเดตเกล็ดหิมะ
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
                        const deposit = f.radius * 0.16;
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

            // เกลี่ยเนินหิมะให้นุ่มนวล
            for (let i = 1; i < numCols - 1; i++) {
                snowPile[i] = (snowPile[i - 1] + snowPile[i] * 2 + snowPile[i + 1]) / 4;
                if (snowPile[i] > maxPileHeight) snowPile[i] -= 0.015;
            }

            // 3. วาดและอัปเดตกล่องของขวัญที่หล่นและกระเด้งบนหิมะ
            for (let i = fallingGifts.length - 1; i >= 0; i--) {
                const g = fallingGifts[i];
                const colIdx = Math.max(0, Math.min(numCols - 1, Math.floor(g.x / colStep)));
                const groundY = height - snowPile[colIdx] - g.size * 0.35;

                if (!g.settled) {
                    g.vy += g.gravity;
                    g.x += g.vx;
                    g.y += g.vy;
                    g.angle += g.vAngle;

                    // ชนกองหิมะด้านล่าง -> กระเด้งดึ๋ง (Elastic Bounce)
                    if (g.y >= groundY) {
                        g.y = groundY;
                        if (g.bounceCount < g.maxBounces) {
                            g.vy = -g.vy * 0.48; // เด้งกลับขึ้นไป ~48%
                            g.vx *= 0.65;
                            g.vAngle = (Math.random() - 0.5) * 0.08;
                            g.bounceCount++;
                            // ทำให้หิมะยุบตัวเป็นแอ่งเล็ก ๆ ตรงจุดที่กล่องตก
                            snowPile[colIdx] = Math.max(4, snowPile[colIdx] - 2.5);
                        } else {
                            g.settled = true;
                            g.angle = (Math.random() - 0.5) * 0.25;
                        }
                    }
                } else {
                    // เมื่อหยุดนิ่งบนกองหิมะแล้ว ค่อย ๆ จางหายไปหลังผ่านไปครู่หนึ่ง
                    g.life -= 0.0045;
                }

                drawGiftBox(g);

                if (g.life <= 0) {
                    fallingGifts.splice(i, 1);
                }
            }

            // 4. วาดกองหิมะที่ทับถมด้านล่างสุดของหน้าจอ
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
    }

    function createFestiveStage() {
        if (document.getElementById('festive-stage-container')) return;

        const container = document.createElement('div');
        container.id = 'festive-stage-container';

        // 1. Canvas ระบบหิมะตก + กองหิมะ + กล่องของขวัญกระเด้ง
        const canvas = document.createElement('canvas');
        canvas.id = 'festive-physics-canvas';
        container.appendChild(canvas);

        // 2. สายไฟประดับด้านบน
        const fairyLights = document.createElement('div');
        fairyLights.className = 'festive-fairy-lights';
        fairyLights.innerHTML = FAIRY_LIGHTS_SVG;
        container.appendChild(fairyLights);

        // 3. ตุ๊กตาหิมะดึ๋งดั๋งมุมซ้ายล่าง
        const snowmanEl = document.createElement('div');
        snowmanEl.className = 'festive-snowman-wrapper';
        snowmanEl.innerHTML = BOUNCY_SNOWMAN_SVG;
        container.appendChild(snowmanEl);

        // 4. กิ่งสนและลูกบอลแกว่งไกวที่มุมขวาล่าง
        const cornerRight = document.createElement('div');
        cornerRight.className = 'festive-corner-right';
        cornerRight.innerHTML = CORNER_PINE_ORNAMENT_SVG;
        container.appendChild(cornerRight);

        // 5. ขบวนกวางเรนเดียร์ 3 ตัวและเลื่อนซานต้า
        const sleighEl = document.createElement('div');
        sleighEl.id = 'festive-santa-sleigh';
        sleighEl.innerHTML = ARTISTIC_SANTA_SLEIGH_SVG;
        container.appendChild(sleighEl);

        document.body.appendChild(container);

        startFestivePhysicsEngine(canvas, sleighEl);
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
