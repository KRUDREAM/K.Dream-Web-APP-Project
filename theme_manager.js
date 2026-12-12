// theme_manager.js - ระบบควบคุมธีมเทศกาลทั่วทั้งแพลตฟอร์ม (Realtime Sync & Custom Vector Graphics)
(function () {
    const SUPABASE_URL = 'https://fvsofdlmpnoeeqcpioeu.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2c29mZGxtcG5vZWVxY3Bpb2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4NjMwMjEsImV4cCI6MjEwNzQzOTAyMX0.U5nHS_fNHFlgR2rTSu0TrXVn_iIrEkvouHHD0zD4zaw';
    const THEME_CACHE_KEY = 'krudream_global_theme';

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
           2. FESTIVE STAGE (Vector Snowflakes & Flying Reindeer)
           ========================================================= */
        #festive-stage-container {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 9999;
            overflow: hidden;
        }
        .vector-snowflake {
            position: absolute;
            top: -24px;
            color: rgba(255, 255, 255, 0.85);
            filter: drop-shadow(0 0 4px rgba(186, 230, 253, 0.65));
            user-select: none;
            animation: vectorSnowfall linear infinite;
        }
        @keyframes vectorSnowfall {
            0% { transform: translateY(-24px) translateX(0px) rotate(0deg); opacity: 0; }
            10% { opacity: 0.85; }
            50% { transform: translateY(50vh) translateX(22px) rotate(180deg); opacity: 0.75; }
            90% { opacity: 0.6; }
            100% { transform: translateY(105vh) translateX(-14px) rotate(360deg); opacity: 0; }
        }

        /* ขบวนกวางเรนเดียร์และเลื่อนซานต้าบินผ่านด้านบน */
        .reindeer-sleigh-flight {
            position: fixed;
            top: 74px;
            left: -340px;
            width: 310px;
            height: 76px;
            pointer-events: none;
            z-index: 9998;
            opacity: 0.92;
            filter: drop-shadow(0 6px 14px rgba(15, 23, 42, 0.35));
            animation: sleighFlyAcross 26s cubic-bezier(0.37, 0, 0.63, 1) infinite;
        }
        @keyframes sleighFlyAcross {
            0% {
                transform: translateX(0) translateY(0px) rotate(-2deg);
                opacity: 0;
            }
            6% {
                opacity: 0.95;
            }
            25% {
                transform: translateX(35vw) translateY(-14px) rotate(-3deg);
            }
            50% {
                transform: translateX(70vw) translateY(6px) rotate(1deg);
            }
            75% {
                transform: translateX(105vw) translateY(-10px) rotate(-2deg);
                opacity: 0.95;
            }
            92% {
                opacity: 0;
            }
            100% {
                transform: translateX(calc(100vw + 420px)) translateY(0px) rotate(0deg);
                opacity: 0;
            }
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

    // SVG เกล็ดหิมะแบบ Vector มินิมอล
    const SNOWFLAKE_SVG = `
        <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <line x1="12" y1="2" x2="12" y2="22"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
            <line x1="19.07" y1="4.93" x2="4.93" y2="19.07"/>
            <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>
        </svg>
    `;

    // SVG ขบวนกวางเรนเดียร์ลากเลื่อนซานต้า (Custom Minimalist Silhouette & Gold Accent)
    const REINDEER_SLEIGH_SVG = `
        <svg viewBox="0 0 360 88" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="sleighCrimson" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#881337"/>
                    <stop offset="100%" stop-color="#4c0519"/>
                </linearGradient>
                <linearGradient id="goldRunner" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#d97706"/>
                    <stop offset="50%" stop-color="#fcd34d"/>
                    <stop offset="100%" stop-color="#b45309"/>
                </linearGradient>
                <linearGradient id="reindeerCoat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#92400e"/>
                    <stop offset="100%" stop-color="#451a03"/>
                </linearGradient>
            </defs>

            <!-- ละอองแสงดาวสีทองด้านหลังเลื่อน -->
            <circle cx="14" cy="54" r="1.8" fill="#fcd34d" opacity="0.75"/>
            <circle cx="28" cy="46" r="1.3" fill="#fde68a" opacity="0.6"/>
            <circle cx="22" cy="63" r="1.5" fill="#f59e0b" opacity="0.5"/>
            <circle cx="38" cy="58" r="1.2" fill="#fef3c7" opacity="0.8"/>

            <!-- เลื่อนซานต้า (Sleigh) -->
            <path d="M46 42 C52 42, 56 50, 68 50 L102 50 C112 50, 118 40, 124 38 L128 42 C122 52, 114 60, 100 60 L62 60 C50 60, 44 52, 42 44 Z" fill="url(#sleighCrimson)" stroke="#fbbf24" stroke-width="1.2"/>
            <!-- ถุงของขวัญสีเขียวเข้ม -->
            <path d="M58 46 C55 34, 65 28, 74 33 C80 36, 80 45, 76 48 Z" fill="#064e3b" stroke="#34d399" stroke-width="0.9"/>
            <!-- ซานต้า (Minimalist Vector) -->
            <circle cx="94" cy="36" r="6.5" fill="#7f1d1d"/>
            <circle cx="95" cy="27" r="4.5" fill="#fde68a"/>
            <!-- หนวดซานต้า -->
            <path d="M92 29 C94 34, 100 33, 100 28 Z" fill="#f8fafc"/>
            <!-- หมวกซานต้า -->
            <path d="M90 24 C92 17, 100 17, 101 24 Z" fill="#881337"/>
            <circle cx="89" cy="20" r="1.8" fill="#f8fafc"/>
            <!-- รางเลื่อนสีทอง -->
            <path d="M44 65 L114 65 C122 65, 127 60, 126 55" stroke="url(#goldRunner)" stroke-width="2.4" stroke-linecap="round"/>
            <line x1="66" y1="60" x2="66" y2="65" stroke="#fbbf24" stroke-width="2"/>
            <line x1="98" y1="60" x2="98" y2="65" stroke="#fbbf24" stroke-width="2"/>

            <!-- สายบังเหียนสีทอง -->
            <path d="M116 42 Q165 48 206 38" stroke="#fbbf24" stroke-width="1" stroke-dasharray="3 2" opacity="0.85"/>
            <path d="M206 38 Q252 44 294 34" stroke="#fbbf24" stroke-width="1" stroke-dasharray="3 2" opacity="0.85"/>

            <!-- กวางเรนเดียร์ตัวที่ 2 (ตัวกลาง) -->
            <g transform="translate(185, 14)">
                <ellipse cx="26" cy="26" rx="13" ry="6.5" fill="url(#reindeerCoat)"/>
                <path d="M35 23 L42 13 L48 15 L41 26 Z" fill="url(#reindeerCoat)"/>
                <ellipse cx="46" cy="13" rx="5.5" ry="3.5" fill="url(#reindeerCoat)"/>
                <!-- เขากวาง -->
                <path d="M43 10 L40 2 M40 6 L37 4 M45 10 L46 2 M46 5 L49 3" stroke="#fcd34d" stroke-width="1.3" stroke-linecap="round"/>
                <!-- ขากวางท่ากระโจน -->
                <path d="M17 30 L10 40 M22 31 L18 42 M33 30 L42 38 M36 28 L46 34" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
                <!-- ปลอกคอเขียวเข้ม -->
                <line x1="36" y1="21" x2="42" y2="24" stroke="#065f46" stroke-width="2.5"/>
            </g>

            <!-- กวางเรนเดียร์ตัวนำหน้า (Rudolph) -->
            <g transform="translate(272, 10)">
                <ellipse cx="26" cy="26" rx="13.5" ry="6.8" fill="url(#reindeerCoat)"/>
                <path d="M35 23 L42 13 L48 15 L41 26 Z" fill="url(#reindeerCoat)"/>
                <ellipse cx="46" cy="13" rx="5.5" ry="3.5" fill="url(#reindeerCoat)"/>
                <!-- เขากวาง -->
                <path d="M43 10 L40 1 M40 6 L37 4 M45 10 L46 1 M46 5 L49 3" stroke="#fcd34d" stroke-width="1.4" stroke-linecap="round"/>
                <!-- จมูกแดงเรืองแสง -->
                <circle cx="51.5" cy="13.5" r="2.2" fill="#ef4444"/>
                <circle cx="51.5" cy="13.5" r="4.5" fill="#ef4444" opacity="0.35"/>
                <!-- ขากวางท่ากระโจน -->
                <path d="M17 30 L9 40 M22 31 L17 42 M33 30 L43 38 M36 28 L47 34" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
                <!-- ปลอกคอแดงเข้ม -->
                <line x1="36" y1="21" x2="42" y2="24" stroke="#991b1b" stroke-width="2.5"/>
            </g>
        </svg>
    `;

    function createFestiveStage() {
        if (document.getElementById('festive-stage-container')) return;

        const container = document.createElement('div');
        container.id = 'festive-stage-container';

        // 1. สร้างเกล็ดหิมะแบบ Vector
        const flakeCount = window.innerWidth < 640 ? 16 : 28;
        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('div');
            flake.className = 'vector-snowflake';
            const size = Math.random() * 9 + 9;
            flake.style.width = `${size}px`;
            flake.style.height = `${size}px`;
            flake.style.left = `${Math.random() * 100}vw`;
            flake.style.animationDuration = `${Math.random() * 8 + 8}s`;
            flake.style.animationDelay = `${Math.random() * 7}s`;
            flake.innerHTML = SNOWFLAKE_SVG;
            container.appendChild(flake);
        }

        // 2. เพิ่มขบวนกวางเรนเดียร์และเลื่อนซานต้าบินผ่าน
        const sleighEl = document.createElement('div');
        sleighEl.className = 'reindeer-sleigh-flight';
        sleighEl.innerHTML = REINDEER_SLEIGH_SVG;
        container.appendChild(sleighEl);

        document.body.appendChild(container);
    }

    function removeFestiveStage() {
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
