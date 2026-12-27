(function () {
  "use strict";

  const DATA = window.CHIAN_DATA;
  if (!DATA) return;

  const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.wChianHomestay_18994102";
  const PLAY_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z"/></svg>`;

  function renderPlayStoreBanner() {
    return `
      <div class="section-block">
        <div class="card app-invite-banner">
          <div class="app-invite-left">
            <img src="assets/img/chian_launcher_logo.png" alt="Chian Homes Android App" class="app-invite-logo" />
            <div class="app-invite-copy">
              <p class="eyebrow" style="margin:0 0 4px;">${t("Ứng dụng Android chính thức", "Official Android App")}</p>
              <h3>${t("Cài app Chian Homes trên CH Play", "Install Chian Homes on Google Play")}</h3>
              <p>${t(
                "Tra cứu phòng, xem ảnh HD, đặt KiotViet nhanh, đọc Sử Việt Cố đô Hoa Lư và bản đồ du lịch Ninh Bình mượt mà ngay trên điện thoại.",
                "Browse rooms, HD gallery, instant KiotViet booking, Hoa Lu history & offline-ready Ninh Binh map right on your phone."
              )}</p>
            </div>
          </div>
          <a href="${PLAY_STORE_URL}" target="_blank" rel="noopener" class="play-store-cta">
            ${PLAY_ICON_SVG}
            <span>
              <small>${t("TẢI NGAY TRÊN", "GET IT ON")}</small>
              <strong>Google Play</strong>
            </span>
          </a>
        </div>
      </div>`;
  }

  // ---------- Storage Helpers ----------
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* ignore quota errors */
    }
  }

  // ---------- Safe HTML Escape ----------
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatVnd(n) {
    return Number(n || 0).toLocaleString("vi-VN") + " đ";
  }

  function formatDateInput(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function diffNights(start, end) {
    const a = new Date(start);
    const b = new Date(end);
    const days = Math.round((b - a) / 86400000);
    return Number.isFinite(days) && days > 0 ? days : 1;
  }

  // ---------- Global State ----------
  const state = {
    lang: loadJson("chian_lang", "vi"), // Default VI
    theme: loadJson("chian_theme", "light"), // Default LIGHT matching app
    activeTab: "home",

    // Home quick finder
    finderBranch: "ALL",
    finderNights: 1,
    finderGuests: 2,

    // Rooms
    roomBranch: "ALL",
    roomCapacity: "ANY",
    showCompare: false,
    favorites: new Set(loadJson("chian_favs", [])),

    // Gallery
    galBranch: "ALL",
    galAlbum: "ALL",
    galLayout: "grid", // 'grid' | 'editorial'
    galLimit: 36,

    // Booking
    bookingTab: "kiotviet", // 'kiotviet' | 'kiotviet_hotel' | 'quick'
    bookingRoomId: DATA.rooms[0]?.id || "a_class",
    checkIn: formatDateInput(1),
    checkOut: formatDateInput(2),
    adults: 2,
    children: 0,
    selectedAddOns: new Set(),
    guestName: "",
    guestPhone: "",
    guestEmail: "",
    guestNote: "",
    lastCreatedSlip: null,
    savedSlips: loadJson("chian_slips", []),

    // History
    historySubTab: "timeline", // 'timeline' | 'figures' | 'heritage' | 'quiz'
    historyEra: "ALL",
    historyRegion: "ALL",
    quizIndex: 0,
    quizSelected: null,
    quizScore: 0,
    quizFinished: false,

    // Ninh Binh Map
    mapMode: "hoalu", // 'hoalu' | 'overview'
    mapOrigin: "CHIAN_1",
    mapCategory: "ALL",
    selectedSpotId: DATA.ninhBinhSpots[0]?.id || "hang_mua",
    mapZoom: 1,
    mapPanX: 0,
    mapPanY: 0,

    // Lightbox
    lightboxList: [],
    lightboxIndex: 0,

    // Modal carousel
    modalGallery: [],
    modalGalleryIdx: 0,
  };

  function isEn() {
    return state.lang === "en";
  }

  function t(vi, en) {
    return isEn() ? en : vi;
  }

  // ---------- Localized Helpers ----------
  function branchObj(branch) {
    if (isEn() && branch.en) return { ...branch, ...branch.en };
    return branch;
  }
  function roomObj(room) {
    if (isEn() && room.en) return { ...room, ...room.en };
    return room;
  }
  function addOnObj(a) {
    if (isEn() && a.en) return { ...a, ...a.en };
    return a;
  }
  function policyObj(p) {
    if (isEn() && p.en) return { ...p, ...p.en };
    return p;
  }
  const ALBUM_LABELS = {
    ALL: ["TẤT CẢ ALBUM", "ALL ALBUMS"],
    EXTERIOR_DAY: ["Ngoại thất ban ngày", "Day Exterior"],
    EXTERIOR_NIGHT: ["Ngoại thất ban đêm", "Night Glow"],
    ROOM_A: ["Phòng A Class", "A Class"],
    ROOM_FAMILY: ["Phòng Family", "Family Suite"],
    ROOM_B: ["Phòng B Class", "B Class"],
    ROOM_C1: ["Phòng C1 Panorama", "C1 Panorama"],
    ROOM_C: ["Phòng C Class", "C Class"],
    CHIAN_2_NATURE: ["Chian 2 Hang Múa", "Mua Cave Cafe"],
  };
  function albumLabel(code) {
    const pair = ALBUM_LABELS[code] || [code, code];
    return isEn() ? pair[1] : pair[0];
  }

  const SPOT_CAT_LABELS = {
    ALL: ["Tất cả", "All"],
    HERITAGE: ["Di sản", "Heritage"],
    NATURE: ["Sinh thái", "Nature"],
    SPIRITUAL: ["Tâm linh", "Spiritual"],
    CHECKIN: ["Check-in", "Night & Views"],
  };
  function spotCatLabel(cat) {
    const p = SPOT_CAT_LABELS[cat] || [cat, cat];
    return isEn() ? p[1] : p[0];
  }

  const SHORT_PIN_LABELS = {
    hang_mua: "Hang Múa",
    pho_co_hoa_lu: "Phố cổ Hoa Lư",
    trang_an: "Tràng An",
    tam_coc: "Tam Cốc",
    bich_dong: "Bích Động",
    co_do_hoa_lu: "Cố đô Hoa Lư",
    am_tien: "Am Tiên",
    thung_nham: "Thung Nham",
    bai_dinh: "Bái Đính",
    van_long: "Vân Long",
    dong_chuong: "Đồng Chương",
    cuc_phuong: "Cúc Phương",
    phat_diem: "Phát Diệm",
  };

  function spotDistanceKm(spot, originId) {
    if (originId === "CHIAN_2") return spot.roadKmChian2;
    if (originId === "CHIAN_HOTEL") return spot.roadKmChianHotel;
    return spot.roadKmChian1;
  }

  function minutesEst(km) {
    if (km <= 0.4) return 2;
    if (km <= 3.0) return Math.max(3, Math.round(km * 3.0));
    return Math.max(5, Math.round(km * 1.9));
  }

  function applyThemeAndLang() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.setAttribute("lang", state.lang);
    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) themeBtn.textContent = state.theme === "dark" ? "☀️" : "🌙";
    const langBtn = document.getElementById("langToggleBtn");
    if (langBtn) langBtn.textContent = state.lang === "vi" ? "EN" : "VI";

    const navLabels = {
      navHome: t("Khám phá", "Explore"),
      navRooms: t("Phòng", "Rooms"),
      navGallery: t("Ảnh", "Gallery"),
      navBooking: t("Đặt", "Book"),
      navHistory: t("Sử Việt", "History"),
      navContact: t("Liên hệ", "Info"),
      headerGetApp: t("Tải app", "Get app"),
    };
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (navLabels[k]) el.textContent = navLabels[k];
    });
  }

  function switchTab(tab, scrollTop = true) {
    state.activeTab = tab;
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    const target = document.getElementById("tab-" + tab);
    if (target) target.classList.add("active");

    document.querySelectorAll("[data-tab]").forEach((btn) => {
      if (btn.classList.contains("nav-link") || btn.classList.contains("bottom-nav-btn")) {
        btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
      }
    });
    renderTab(tab);
    if (scrollTop) window.scrollTo({ top: 0, behavior: "smooth" });
    if (location.hash !== "#" + tab) {
      history.replaceState(null, "", "#" + tab);
    }
  }

  function renderTab(tab) {
    if (tab === "home") renderHome();
    else if (tab === "rooms") renderRooms();
    else if (tab === "gallery") renderGallery();
    else if (tab === "booking") renderBooking();
    else if (tab === "history") renderHistory();
    else if (tab === "contact") renderContact();
  }

  // ---------- 1. HOME / EXPLORE ----------
  function renderHome() {
    const el = document.getElementById("tab-home");
    const amenities = isEn()
      ? [
          ["🏊", "Garden Pool", "All-day outdoor pool & private mini pools"],
          ["📶", "High-Speed Wi-Fi", "Seamless coverage in every room & cafe"],
          ["☕", "Chian 2 Cafe & Koi", "Riverside nature cafe, Koi pond & campfire"],
          ["🍽", "Local Dining", "Vietnamese dishes, snacks, cocktails & craft beer"],
          ["🛵", "Motorbikes & Tours", "Scooter rentals & Trang An / Mua Cave tickets"],
          ["🅿️", "Free Parking", "24/7 secure parking for bikes and cars"],
        ]
      : [
          ["🏊", "Hồ bơi sân vườn", "Hồ bơi lớn & bể bơi 4 mùa mini riêng"],
          ["📶", "Wi-Fi tốc độ cao", "Phủ sóng toàn khuôn viên phòng & cafe"],
          ["☕", "Chian 2 Cafe & Koi", "Cafe ven sông, hồ cá Koi & đốt lửa trại"],
          ["🍽", "Nhà hàng địa phương", "Món Việt, đồ ăn nhẹ, cocktail & bia tươi"],
          ["🛵", "Thuê xe & Tour", "Xe máy, xe đạp & vé Tràng An – Hang Múa"],
          ["🅿️", "Bãi đỗ xe miễn phí", "An ninh 24/7 cho cả xe máy và ô tô"],
        ];

    const previewPhotos = DATA.gallery.slice(0, 8);
    const featuredRooms = DATA.rooms.slice(0, 3);

    el.innerHTML = `
      <div class="hero-wrap">
        <img src="${esc(DATA.meta.heroImage)}" alt="Chian Homes Ninh Bình" class="hero-bg" />
        <div class="hero-scrim"></div>
        <div class="hero-content">
          <div class="hero-top-row">
            <span class="hero-pill">📍 ${t("Hoa Lư • Ninh Bình", "Hoa Lu • Ninh Binh")}</span>
            <span class="hero-pill">★ ${esc(DATA.meta.ratingScore)} &bull; ${DATA.meta.reviewCount} ${t("đánh giá", "reviews")}</span>
          </div>
          <div class="hero-logo-row">
            <img src="${esc(DATA.meta.logoWordmark)}" alt="Chian Homes" class="hero-wordmark" />
          </div>
          <h1 class="hero-title">${t("Nghỉ dưỡng an yên giữa lòng Hoa Lư", "Serene stay in the heart of Hoa Lu")}</h1>
          <p class="hero-subtitle">${t(
            "Không gian nghỉ dưỡng mộc mạc tone nâu be, hồ bơi xanh mát & Cafe ven sông giữa lòng Hoa Lư.",
            "A serene Mediterranean-inspired sanctuary with pools, breeze-block gardens & riverside cafe in Hoa Lu."
          )}</p>
          <div class="hero-cta-row">
            <button class="btn btn-primary" id="heroBookBtn">${t("Đặt phòng ngay", "Book now")}</button>
            <button class="btn btn-outline" style="color:#fff8f0; border-color:rgba(255,248,240,0.55); background:rgba(31,19,11,0.3);" id="heroRoomsBtn">${t("Xem các hạng phòng", "Explore rooms")}</button>
            <a href="${PLAY_STORE_URL}" target="_blank" rel="noopener" class="btn hero-play-btn">${PLAY_ICON_SVG} <span>${t("Tải app CH Play", "Get Android App")}</span></a>
            <a href="tel:${esc(DATA.meta.hotlineTel)}" class="btn btn-outline" style="color:#fff8f0; border-color:rgba(255,248,240,0.4);">📞 ${esc(DATA.meta.hotlineDisplay)}</a>
          </div>
        </div>
      </div>

      <!-- Quick Room Finder -->
      <div class="quick-finder">
        <div class="finder-grid">
          <div>
            <span class="finder-label">${t("Cơ sở lưu trú", "Property")}</span>
            <div class="chip-row">
              ${[
                ["ALL", t("Tất cả", "All")],
                ["CHIAN_1", t("Chian 1 Hoa Lư", "Chian 1")],
                ["CHIAN_2", t("Chian 2 Hang Múa", "Chian 2")],
              ]
                .map(
                  ([k, lbl]) =>
                    `<button class="chip ${state.finderBranch === k ? "active" : ""}" data-finder-branch="${k}">${lbl}</button>`
                )
                .join("")}
            </div>
          </div>
          <div>
            <span class="finder-label">${t("Số đêm lưu trú", "Nights")}</span>
            <div class="stepper">
              <button class="stepper-btn" id="finderNightDec">−</button>
              <span class="stepper-val">${state.finderNights} ${t("đêm", state.finderNights === 1 ? "night" : "nights")}</span>
              <button class="stepper-btn" id="finderNightInc">+</button>
            </div>
          </div>
          <div>
            <span class="finder-label">${t("Số khách", "Guests")}</span>
            <div class="stepper">
              <button class="stepper-btn" id="finderGuestDec">−</button>
              <span class="stepper-val">${state.finderGuests} ${t("khách", state.finderGuests === 1 ? "guest" : "guests")}</span>
              <button class="stepper-btn" id="finderGuestInc">+</button>
            </div>
          </div>
          <button class="btn btn-primary" id="finderSubmitBtn">${t("Xem phòng phù hợp", "Find rooms")}</button>
        </div>
      </div>

      <!-- Branches -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Hệ thống cơ sở", "Our properties")}</p>
            <h2 class="section-title">${t("Hệ thống cơ sở tại Ninh Bình", "Our stays in Ninh Binh")}</h2>
          </div>
          <button class="btn btn-ghost" id="homeGoContact">${t("Bản đồ & Liên hệ →", "Map & Info →")}</button>
        </div>
        <div class="grid-3">
          ${DATA.branches
            .map((raw) => {
              const b = branchObj(raw);
              return `
                <article class="card branch-card">
                  <div class="branch-img-wrap">
                    <img src="${esc(b.image)}" alt="${esc(b.name)}" loading="lazy" />
                    <span class="badge ${b.isComingSoon ? "badge-coming-soon" : ""} branch-img-badge">
                      ${b.isComingSoon ? t("Sắp đi vào hoạt động", "Coming soon") : esc(b.distanceNote)}
                    </span>
                  </div>
                  <div class="branch-body">
                    <h3 class="branch-title">${esc(b.name)}</h3>
                    <p class="branch-sub">${esc(b.subtitle)}</p>
                    <p class="branch-meta">📍 ${esc(b.address)}</p>
                    <ul class="bullet-list">
                      ${b.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}
                    </ul>
                    <div class="card-footer-actions">
                      ${
                        b.isComingSoon
                          ? `<button class="btn btn-primary btn-sm" data-book-hotel="1">${t("Đặt Chian Hotel", "Book Chian Hotel")}</button>
                             <button class="btn btn-tonal btn-sm" data-go-contact-origin="CHIAN_HOTEL">${t("Vị trí", "Location")}</button>`
                          : `<button class="btn btn-primary btn-sm" data-branch-rooms="${esc(b.id)}">${t("Xem phòng tại đây", "View rooms")}</button>`
                      }
                      <a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}">${t("Google Maps", "Google Maps")}</a>
                    </div>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      </div>

      <!-- Featured Rooms -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Hạng phòng tiêu biểu", "Signature stays")}</p>
            <h2 class="section-title">${t("Nghỉ dưỡng tinh tế & tiện nghi", "Warm, organic comfort")}</h2>
          </div>
          <button class="btn btn-ghost" id="homeAllRooms">${t("Tất cả phòng →", "All rooms →")}</button>
        </div>
        <div class="grid-3">
          ${featuredRooms.map((r) => roomCardHtml(r)).join("")}
        </div>
      </div>

      <!-- Gallery Preview Strip (No "Mở bộ sưu tập" teaser card per app preference) -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Ảnh thực tế", "Real photography")}</p>
            <h2 class="section-title">${t("Thư viện hình ảnh Chian Homes", "Chian Homes Gallery")}</h2>
          </div>
          <button class="btn btn-ghost" id="homeAllPhotos">${t(`Xem tất cả (${DATA.gallery.length}) →`, `View all (${DATA.gallery.length}) →`)}</button>
        </div>
        <div class="preview-strip">
          ${previewPhotos
            .map(
              (p, i) => `
              <div class="preview-tile" data-preview-idx="${i}">
                <img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" />
              </div>`
            )
            .join("")}
        </div>
      </div>

      <!-- Amenities -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Tiện ích đồng bộ", "Thoughtful amenities")}</p>
            <h2 class="section-title">${t("Trải nghiệm trọn vẹn tại Chian", "Complete stay experience")}</h2>
          </div>
        </div>
        <div class="amenities-grid">
          ${amenities
            .map(
              ([ico, title, desc]) => `
              <div class="amenity-card">
                <div class="amenity-ico">${ico}</div>
                <div>
                  <h4>${esc(title)}</h4>
                  <p>${esc(desc)}</p>
                </div>
              </div>`
            )
            .join("")}
        </div>
      </div>

      ${renderPlayStoreBanner()}
    `;

    el.querySelector("#heroBookBtn").onclick = () => switchTab("booking");
    el.querySelector("#heroRoomsBtn").onclick = () => switchTab("rooms");
    el.querySelector("#homeGoContact").onclick = () => switchTab("contact");
    el.querySelector("#homeAllRooms").onclick = () => switchTab("rooms");
    el.querySelector("#homeAllPhotos").onclick = () => switchTab("gallery");

    el.querySelectorAll("[data-finder-branch]").forEach((btn) => {
      btn.onclick = () => {
        state.finderBranch = btn.getAttribute("data-finder-branch");
        renderHome();
      };
    });
    el.querySelector("#finderNightDec").onclick = () => {
      state.finderNights = Math.max(1, state.finderNights - 1);
      renderHome();
    };
    el.querySelector("#finderNightInc").onclick = () => {
      state.finderNights = Math.min(30, state.finderNights + 1);
      renderHome();
    };
    el.querySelector("#finderGuestDec").onclick = () => {
      state.finderGuests = Math.max(1, state.finderGuests - 1);
      renderHome();
    };
    el.querySelector("#finderGuestInc").onclick = () => {
      state.finderGuests = Math.min(10, state.finderGuests + 1);
      renderHome();
    };
    el.querySelector("#finderSubmitBtn").onclick = () => {
      state.roomBranch = state.finderBranch;
      state.roomCapacity = state.finderGuests >= 3 ? "FAMILY" : state.finderGuests === 2 ? "COUPLE" : "ANY";
      switchTab("rooms");
    };

    el.querySelectorAll("[data-branch-rooms]").forEach((btn) => {
      btn.onclick = () => {
        state.roomBranch = btn.getAttribute("data-branch-rooms");
        state.roomCapacity = "ANY";
        switchTab("rooms");
      };
    });
    el.querySelectorAll("[data-go-contact-origin]").forEach((btn) => {
      btn.onclick = () => {
        state.mapOrigin = btn.getAttribute("data-go-contact-origin");
        switchTab("contact");
      };
    });
    el.querySelectorAll("[data-book-hotel]").forEach((btn) => {
      btn.onclick = () => {
        state.bookingTab = "kiotviet_hotel";
        switchTab("booking");
      };
    });
    el.querySelectorAll("[data-preview-idx]").forEach((tile) => {
      tile.onclick = () => openLightbox(previewPhotos, Number(tile.getAttribute("data-preview-idx")));
    });

    bindRoomCardActions(el);
  }

  // ---------- 2. ROOMS ----------
  function roomCardHtml(raw) {
    const r = roomObj(raw);
    const saved = state.favorites.has(r.id);
    const estTotal = r.pricePerNightVnd * state.finderNights;
    return `
      <article class="card room-card">
        <div class="room-img-wrap" data-open-room="${esc(r.id)}">
          <img src="${esc(r.image)}" alt="${esc(r.name)}" loading="lazy" />
          ${r.badge ? `<span class="badge badge-secondary branch-img-badge">${esc(r.badge)}</span>` : ""}
          <button class="room-fav-btn ${saved ? "saved" : ""}" data-fav-room="${esc(r.id)}" aria-label="${t("Lưu yêu thích", "Favorite")}">
            ${saved ? "♥" : "♡"}
          </button>
        </div>
        <div class="room-body">
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:var(--secondary);">
            ${r.branchId === "CHIAN_2" ? "Chian 2 Hang Múa" : "Chian 1 Hoa Lư"} &bull; ${r.roomCount} ${t("căn", "units")}
          </div>
          <h3 class="room-name">${esc(r.name)}</h3>
          <p class="branch-sub">${esc(r.subtitle)}</p>
          <div class="room-specs">
            <span class="spec-pill">📐 ${r.areaSqm} m²</span>
            <span class="spec-pill">👤 ${t("Tối đa", "Up to")} ${r.maxGuests}</span>
            <span class="spec-pill">🛏 ${esc(r.bedSummary)}</span>
          </div>
          <div class="room-price-row">
            <div>
              ${r.originalPricePerNightVnd ? `<span class="price-old">${formatVnd(r.originalPricePerNightVnd)}</span>` : ""}
              <span class="price-main">${formatVnd(r.pricePerNightVnd)}</span>
              <span style="font-size:12px; color:var(--text-muted);"> ${t("/ đêm", "/ night")}</span>
              ${state.finderNights > 1 ? `<div style="font-size:11.5px; color:var(--tertiary); font-weight:600;">${t(`Ước tính ${state.finderNights} đêm:`, `Est. ${state.finderNights} nights:`)} ${formatVnd(estTotal)}</div>` : ""}
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-outline btn-sm" data-open-room="${esc(r.id)}">${t("Chi tiết", "Details")}</button>
              <button class="btn btn-primary btn-sm" data-book-room="${esc(r.id)}">${t("Đặt", "Book")}</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function bindRoomCardActions(container) {
    container.querySelectorAll("[data-fav-room]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute("data-fav-room");
        if (state.favorites.has(id)) state.favorites.delete(id);
        else state.favorites.add(id);
        saveJson("chian_favs", Array.from(state.favorites));
        renderTab(state.activeTab);
      };
    });
    container.querySelectorAll("[data-open-room]").forEach((el) => {
      el.onclick = () => openRoomModal(el.getAttribute("data-open-room"));
    });
    container.querySelectorAll("[data-book-room]").forEach((btn) => {
      btn.onclick = () => {
        state.bookingRoomId = btn.getAttribute("data-book-room");
        state.bookingTab = "quick";
        switchTab("booking");
      };
    });
  }

  function renderRooms() {
    const el = document.getElementById("tab-rooms");
    const filtered = DATA.rooms.filter((r) => {
      if (state.roomBranch === "FAVORITES" && !state.favorites.has(r.id)) return false;
      if (state.roomBranch === "CHIAN_1" && r.branchId !== "CHIAN_1") return false;
      if (state.roomBranch === "CHIAN_2" && r.branchId !== "CHIAN_2") return false;
      if (state.roomCapacity === "COUPLE" && r.maxGuests < 2) return false;
      if (state.roomCapacity === "FAMILY" && r.maxGuests < 3) return false;
      return true;
    });

    el.innerHTML = `
      <div class="page-header">
        <div>
          <p class="eyebrow">${t("Danh mục lưu trú", "Accommodation")}</p>
          <h1 class="page-title">${t("Phòng nghỉ & Thông số", "Rooms & Specifications")}</h1>
        </div>
        <button class="btn btn-tonal btn-sm" id="toggleCompareBtn">
          ${state.showCompare ? t("Ẩn bảng so sánh", "Hide comparison") : t("So sánh phòng", "Compare rooms")}
        </button>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
        <div class="chip-row">
          ${[
            ["ALL", t("Tất cả cơ sở", "All branches")],
            ["CHIAN_1", t("Chian 1 Hoa Lư", "Chian 1 Hoa Lu")],
            ["CHIAN_2", t("Chian 2 Hang Múa", "Chian 2 Mua Cave")],
            ["FAVORITES", `♥ ${t("Yêu thích", "Favorites")} (${state.favorites.size})`],
          ]
            .map(
              ([k, lbl]) =>
                `<button class="chip ${state.roomBranch === k ? "active" : ""}" data-rbranch="${k}">${lbl}</button>`
            )
            .join("")}
        </div>
        <div class="chip-row">
          ${[
            ["ANY", t("Mọi số khách", "Any guests")],
            ["COUPLE", t("Từ 2 khách", "2+ guests")],
            ["FAMILY", t("Gia đình 3–4 khách", "3–4 guests")],
          ]
            .map(
              ([k, lbl]) =>
                `<button class="chip ${state.roomCapacity === k ? "active" : ""}" data-rcap="${k}">${lbl}</button>`
            )
            .join("")}
        </div>
      </div>

      ${
        state.showCompare
          ? `<div class="compare-wrap">
              <table class="compare-table">
                <thead>
                  <tr>
                    <th>${t("Hạng phòng", "Room")}</th>
                    <th>${t("Cơ sở", "Branch")}</th>
                    <th>${t("Diện tích", "Area")}</th>
                    <th>${t("Khách", "Guests")}</th>
                    <th>${t("Giường", "Bedding")}</th>
                    <th>${t("Giá / đêm", "Rate / night")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${DATA.rooms
                    .map((raw) => {
                      const r = roomObj(raw);
                      return `<tr>
                        <td><strong>${esc(r.name)}</strong></td>
                        <td>${r.branchId === "CHIAN_2" ? "Chian 2" : "Chian 1"}</td>
                        <td>${r.areaSqm} m²</td>
                        <td>${r.maxGuests}</td>
                        <td>${esc(r.bedSummary)}</td>
                        <td><strong style="color:var(--primary)">${formatVnd(r.pricePerNightVnd)}</strong></td>
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>`
          : ""
      }

      ${
        filtered.length
          ? `<div class="grid-3">${filtered.map((r) => roomCardHtml(r)).join("")}</div>`
          : `<div class="card" style="padding:36px; text-align:center;">
              <h3 style="margin:0 0 8px;">${t("Không có phòng phù hợp bộ lọc", "No rooms match these filters")}</h3>
              <p style="color:var(--text-muted); margin:0 0 16px;">${t("Hãy đặt lại bộ lọc để xem toàn bộ phòng nghỉ tại Chian Homes.", "Reset filters to view all Chian Homes rooms.")}</p>
              <button class="btn btn-primary btn-sm" id="resetRoomsBtn">${t("Đặt lại bộ lọc", "Reset filters")}</button>
            </div>`
      }
    `;

    el.querySelector("#toggleCompareBtn").onclick = () => {
      state.showCompare = !state.showCompare;
      renderRooms();
    };
    el.querySelectorAll("[data-rbranch]").forEach((btn) => {
      btn.onclick = () => {
        state.roomBranch = btn.getAttribute("data-rbranch");
        renderRooms();
      };
    });
    el.querySelectorAll("[data-rcap]").forEach((btn) => {
      btn.onclick = () => {
        state.roomCapacity = btn.getAttribute("data-rcap");
        renderRooms();
      };
    });
    const resetBtn = el.querySelector("#resetRoomsBtn");
    if (resetBtn) {
      resetBtn.onclick = () => {
        state.roomBranch = "ALL";
        state.roomCapacity = "ANY";
        renderRooms();
      };
    }
    bindRoomCardActions(el);
  }

  function openRoomModal(roomId) {
    const raw = DATA.rooms.find((x) => x.id === roomId);
    if (!raw) return;
    const r = roomObj(raw);
    const branch = branchObj(DATA.branches.find((b) => b.id === r.branchId) || DATA.branches[0]);
    state.modalGallery = r.galleryImages && r.galleryImages.length ? r.galleryImages : [r.image];
    state.modalGalleryIdx = 0;

    const modalBody = document.getElementById("detailModalContent");
    modalBody.innerHTML = `
      <div class="carousel-wrap">
        <img id="modalCarouselImg" src="${esc(state.modalGallery[0])}" alt="${esc(r.name)}" />
        ${
          state.modalGallery.length > 1
            ? `<button class="carousel-nav prev" id="modalPrev">❮</button>
               <button class="carousel-nav next" id="modalNext">❯</button>`
            : ""
        }
        <span class="badge branch-img-badge" style="top:auto; bottom:12px; left:12px;" id="modalImgCounter">
          1 / ${state.modalGallery.length}
        </span>
      </div>
      <div class="modal-body" style="padding-top:20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
          <div>
            <p class="eyebrow">${esc(branch.name)} &bull; ${r.roomCount} ${t("PHÒNG", "UNITS")}</p>
            <h2 class="section-title">${esc(r.name)}</h2>
          </div>
          <div style="text-align:right;">
            <div class="price-main" style="font-size:22px;">${formatVnd(r.pricePerNightVnd)}</div>
            <div style="font-size:12px; color:var(--text-muted);">${t("/ đêm", "/ night")}</div>
          </div>
        </div>
        <p style="color:var(--text-muted); margin:12px 0;">${esc(r.description)}</p>
        <div class="room-specs" style="margin-bottom:14px;">
          <span class="spec-pill">📐 ${r.areaSqm} m²</span>
          <span class="spec-pill">👤 ${t("Tối đa", "Up to")} ${r.maxGuests}</span>
          <span class="spec-pill">🛏 ${esc(r.bedSummary)}</span>
          <span class="spec-pill">🌿 ${esc(r.viewType)}</span>
        </div>
        <h4 style="margin:14px 0 8px;">${t("Tiện nghi đi kèm trong phòng", "In-room amenities")}</h4>
        <ul class="bullet-list">${r.amenities.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
        <p style="font-size:13px; color:var(--text-muted); margin:14px 0;">
          <strong>${t("Địa chỉ:", "Address:")}</strong> ${esc(branch.address)} &bull; ${t("Nhận phòng 14:00 • Trả phòng 12:00", "Check-in 14:00 • Check-out 12:00")}
        </p>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary" id="modalBookRoomBtn">${t("Chọn đặt phòng này", "Book this room")}</button>
          <a class="btn btn-secondary" href="${esc(DATA.meta.kiotVietUrl)}" target="_blank" rel="noopener">${t("Đặt qua KiotViet ↗", "Book on KiotViet ↗")}</a>
        </div>
      </div>
    `;

    const imgEl = modalBody.querySelector("#modalCarouselImg");
    const cntEl = modalBody.querySelector("#modalImgCounter");
    const updateSlide = () => {
      imgEl.src = state.modalGallery[state.modalGalleryIdx];
      cntEl.textContent = `${state.modalGalleryIdx + 1} / ${state.modalGallery.length}`;
    };
    const prev = modalBody.querySelector("#modalPrev");
    const next = modalBody.querySelector("#modalNext");
    if (prev) {
      prev.onclick = () => {
        state.modalGalleryIdx = (state.modalGalleryIdx - 1 + state.modalGallery.length) % state.modalGallery.length;
        updateSlide();
      };
    }
    if (next) {
      next.onclick = () => {
        state.modalGalleryIdx = (state.modalGalleryIdx + 1) % state.modalGallery.length;
        updateSlide();
      };
    }
    modalBody.querySelector("#modalBookRoomBtn").onclick = () => {
      closeModal();
      state.bookingRoomId = r.id;
      state.bookingTab = "quick";
      switchTab("booking");
    };
    openModal();
  }

  // ---------- 3. GALLERY (HD Chian 1 first, Chian 2, Chian Hotel placeholder) ----------
  function renderGallery() {
    const el = document.getElementById("tab-gallery");
    const isHotelTab = state.galBranch === "CHIAN_HOTEL";
    const chian1Count = DATA.gallery.filter((p) => p.branchId === "CHIAN_1").length;
    const chian2Count = DATA.gallery.filter((p) => p.branchId === "CHIAN_2").length;
    const hotelPhotos = DATA.gallery.filter((p) => p.branchId === "CHIAN_HOTEL");

    const branchFiltered = DATA.gallery.filter((p) => {
      if (state.galBranch === "CHIAN_1") return p.branchId === "CHIAN_1";
      if (state.galBranch === "CHIAN_2") return p.branchId === "CHIAN_2";
      if (state.galBranch === "CHIAN_HOTEL") return p.branchId === "CHIAN_HOTEL";
      return true;
    });
    const albumsAvailable = ["ALL", ...new Set(branchFiltered.map((p) => p.album))];
    if (!albumsAvailable.includes(state.galAlbum)) state.galAlbum = "ALL";

    const finalPhotos =
      state.galAlbum === "ALL" ? branchFiltered : branchFiltered.filter((p) => p.album === state.galAlbum);
    const visible = finalPhotos.slice(0, state.galLimit);

    el.innerHTML = `
      <div class="gallery-cover">
        <img src="assets/img/real_chian1_day.jpg" alt="Chian Homes Gallery" />
        <div class="gallery-cover-overlay"></div>
        <div class="gallery-cover-inner">
          <p class="eyebrow" style="color:rgba(255,248,240,0.85);">NINH BÌNH • HOA LƯ &amp; HANG MÚA</p>
          <h1>Chian Homes</h1>
          <p style="margin:0; font-size:13px; letter-spacing:0.14em; text-transform:uppercase; opacity:0.9;">
            ${t(`BỘ SƯU TẬP ${DATA.gallery.length} ẢNH HD THỰC TẾ`, `${DATA.gallery.length} HD AUTHENTIC PHOTOGRAPHS`)}
          </p>
        </div>
      </div>

      <div class="gallery-toolbar">
        <div class="gallery-toolbar-top">
          <div class="chip-row">
            ${[
              ["ALL", `${t("TẤT CẢ", "ALL")} (${DATA.gallery.length})`],
              ["CHIAN_1", `CHIAN 1 (${chian1Count})`],
              ["CHIAN_2", `CHIAN 2 (${chian2Count})`],
              ["CHIAN_HOTEL", hotelPhotos.length ? `CHIAN HOTEL (${hotelPhotos.length})` : t("CHIAN HOTEL (Sắp cập nhật)", "CHIAN HOTEL (Soon)")],
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="chip ${state.galBranch === k ? "active" : ""}" data-gbranch="${k}">${lbl}</button>`
              )
              .join("")}
          </div>
          ${
            !isHotelTab || hotelPhotos.length
              ? `<div class="segmented-tabs">
                  <button class="seg-btn ${state.galLayout === "grid" ? "active" : ""}" data-glayout="grid">${t("Lưới", "Grid")}</button>
                  <button class="seg-btn ${state.galLayout === "editorial" ? "active" : ""}" data-glayout="editorial">${t("Tạp chí", "Editorial")}</button>
                </div>`
              : ""
          }
        </div>
        ${
          !isHotelTab || hotelPhotos.length
            ? `<div class="chip-row">
                ${albumsAvailable
                  .map((a) => {
                    const cnt = a === "ALL" ? branchFiltered.length : branchFiltered.filter((p) => p.album === a).length;
                    return `<button class="chip ${state.galAlbum === a ? "active" : ""}" data-galbum="${a}">${esc(albumLabel(a))} (${cnt})</button>`;
                  })
                  .join("")}
              </div>`
            : ""
        }
      </div>

      ${
        isHotelTab && hotelPhotos.length === 0
          ? `<div class="card hotel-placeholder-card">
              <span class="badge badge-coming-soon">${t("Sắp đi vào hoạt động", "Opening soon")}</span>
              <h2 class="section-title">Chian Hotel &bull; 75 Trịnh Tú</h2>
              <p style="max-width:560px; margin:0; color:var(--text-muted); font-size:14px;">
                ${t(
                  "Bộ sưu tập ảnh thực tế của Chian Hotel (75 Đường Trịnh Tú, KĐT Xuân Thành, TP. Hoa Lư, Ninh Bình) đang được hoàn thiện và sẽ sớm được cập nhật tại đây.",
                  "Authentic photography for Chian Hotel (75 Trinh Tu St, Xuan Thanh Urban Area, Hoa Lu, Ninh Binh) is being prepared and will be published here soon."
                )}
              </p>
              <div class="hotel-placeholder-preview">
                <img src="assets/img/real_chian1_night_walk.jpg" alt="Chian Hotel preview" />
                <div class="hotel-placeholder-overlay">${t("Ảnh thực tế Chian Hotel đang cập nhật", "Chian Hotel Gallery Coming Soon")}</div>
              </div>
              <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:4px;">
                <button class="btn btn-primary" id="hotelGalleryBookBtn">${t("Đặt phòng Chian Hotel (KiotViet)", "Book Chian Hotel (KiotViet)")}</button>
                <a class="btn btn-outline" href="https://www.google.com/maps/search/?api=1&query=20.2732,105.9638" target="_blank" rel="noopener">${t("Xem vị trí 75 Trịnh Tú ↗", "View 75 Trinh Tu Map ↗")}</a>
              </div>
            </div>`
          : `<div class="gallery-grid ${state.galLayout === "editorial" ? "editorial" : ""}">
              ${visible
                .map(
                  (p, idx) => `
                  <div class="gallery-item" data-gal-idx="${idx}">
                    <img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" />
                    <div class="gallery-caption">${esc(isEn() ? albumLabel(p.album) : p.title)}</div>
                  </div>`
                )
                .join("")}
            </div>
            ${
              finalPhotos.length > state.galLimit
                ? `<div class="load-more-wrap">
                    <button class="btn btn-primary" id="galLoadMoreBtn">
                      ${t(`Xem thêm ảnh (${finalPhotos.length - state.galLimit} ảnh còn lại)`, `Load more (${finalPhotos.length - state.galLimit} remaining)`)}
                    </button>
                  </div>`
                : ""
            }`
      }
    `;

    el.querySelectorAll("[data-gbranch]").forEach((btn) => {
      btn.onclick = () => {
        state.galBranch = btn.getAttribute("data-gbranch");
        state.galAlbum = "ALL";
        state.galLimit = 36;
        renderGallery();
      };
    });
    el.querySelectorAll("[data-galbum]").forEach((btn) => {
      btn.onclick = () => {
        state.galAlbum = btn.getAttribute("data-galbum");
        state.galLimit = 36;
        renderGallery();
      };
    });
    el.querySelectorAll("[data-glayout]").forEach((btn) => {
      btn.onclick = () => {
        state.galLayout = btn.getAttribute("data-glayout");
        renderGallery();
      };
    });
    const more = el.querySelector("#galLoadMoreBtn");
    if (more) {
      more.onclick = () => {
        state.galLimit += 48;
        renderGallery();
      };
    }
    const hotelBookBtn = el.querySelector("#hotelGalleryBookBtn");
    if (hotelBookBtn) {
      hotelBookBtn.onclick = () => {
        state.bookingTab = "kiotviet_hotel";
        switchTab("booking");
      };
    }
    el.querySelectorAll("[data-gal-idx]").forEach((item) => {
      item.onclick = () => openLightbox(finalPhotos, Number(item.getAttribute("data-gal-idx")));
    });
  }

  // ---------- 4. BOOKING (Cleaned heading: "Đặt phòng & Thanh toán") ----------
  function renderBooking() {
    const el = document.getElementById("tab-booking");
    const room = roomObj(DATA.rooms.find((r) => r.id === state.bookingRoomId) || DATA.rooms[0]);
    const nights = diffNights(state.checkIn, state.checkOut);
    const roomSubtotal = room.pricePerNightVnd * nights;
    const addOnsSubtotal = DATA.addOnServices
      .filter((a) => state.selectedAddOns.has(a.id))
      .reduce((acc, a) => acc + a.priceVnd, 0);
    const grandTotal = roomSubtotal + addOnsSubtotal;

    const hotelKiotUrl = DATA.meta.chianHotelKiotVietUrl || "https://bookhotel.kiotviet.vn/chianhotel";
    const isHomestayKiot = state.bookingTab === "kiotviet";
    const isHotelKiot = state.bookingTab === "kiotviet_hotel";
    const activeKiotUrl = isHotelKiot ? hotelKiotUrl : DATA.meta.kiotVietUrl;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${t("Đặt phòng & Thanh toán", "Reservations & Payment")}</h1>
        </div>
        <div class="segmented-tabs">
          <button class="seg-btn ${isHomestayKiot ? "active" : ""}" data-btab="kiotviet">${t("Chian 1 & 2 (KiotViet)", "Chian 1 & 2")}</button>
          <button class="seg-btn ${isHotelKiot ? "active" : ""}" data-btab="kiotviet_hotel">${t("Chian Hotel (KiotViet)", "Chian Hotel")}</button>
          <button class="seg-btn ${state.bookingTab === "quick" ? "active" : ""}" data-btab="quick">${t("Tính giá nhanh", "Quick Estimate")}</button>
        </div>
      </div>

      ${
        isHomestayKiot || isHotelKiot
          ? `
          <div class="card kiotviet-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
              <div>
                <h3 style="margin:0 0 4px; font-family:var(--font-display); font-size:20px;">
                  ${isHotelKiot ? t("Chian Hotel • 75 Trịnh Tú", "Chian Hotel • 75 Trinh Tu") : t("Chian 1 & Chian 2 • Hoa Lư & Hang Múa", "Chian 1 & Chian 2 • Hoa Lu & Mua Cave")}
                </h3>
                <p style="margin:0; font-size:13.5px; color:var(--text-muted); max-width:680px;">
                  ${
                    isHotelKiot
                      ? t(
                          "Liên kết đặt phòng KiotViet chính thức cho Chian Hotel tại 75 Đường Trịnh Tú, TP. Hoa Lư, Ninh Bình.",
                          "Official KiotViet booking portal for Chian Hotel at 75 Trinh Tu St, Hoa Lu, Ninh Binh."
                        )
                      : t(
                          "Đồng bộ trực tiếp với KiotViet Hotel — đơn đặt phòng và thanh toán QR chuyển thẳng về Chian Homestay Hoa Lư.",
                          "Live KiotViet booking engine — reservations & QR payments sync directly to Chian Homestay Hoa Lu."
                        )
                  }
                </p>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <a class="btn btn-primary" href="${esc(activeKiotUrl)}" target="_blank" rel="noopener">${isHotelKiot ? t("Mở KiotViet Chian Hotel ↗", "Open Chian Hotel Portal ↗") : t("Mở trang đặt phòng KiotViet ↗", "Open KiotViet Portal ↗")}</a>
                <button class="btn btn-outline" id="switchQuickBtn">${t("Tính giá nhanh", "Quick estimate")}</button>
              </div>
            </div>
            <div class="kiotviet-frame-wrap">
              <iframe src="${esc(activeKiotUrl)}" title="${isHotelKiot ? "KiotViet Chian Hotel" : "KiotViet Chian Homes"}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
            </div>
            <p style="margin:0; font-size:12px; color:var(--text-muted);">
              ${t(
                "Nếu khung đặt phòng bên trên không hiển thị do trình duyệt chặn nhúng chéo, hãy bấm nút mở KiotViet phía trên.",
                "If the embedded frame is blocked by your browser, use the 'Open KiotViet' button above."
              )}
            </p>
          </div>
          `
          : `
          ${
            state.lastCreatedSlip
              ? `<div class="slip-alert" style="margin-bottom:18px;">
                  <div style="display:flex; justify-content:space-between; gap:10px; align-items:flex-start; flex-wrap:wrap;">
                    <div>
                      <strong style="font-size:16px;">${t(`Đã tạo phiếu đặt phòng ${state.lastCreatedSlip.code}`, `Booking slip ${state.lastCreatedSlip.code} created`)}</strong>
                      <p style="margin:4px 0 10px; font-size:13.5px;">${t("Gửi ngay thông tin phiếu cho lễ tân Chian Homes để xác nhận giữ phòng nhanh nhất:", "Send this slip directly to Chian Homes reception for fast confirmation:")}</p>
                    </div>
                    <button class="btn btn-sm btn-ghost" id="dismissSlipBtn">${t("Đóng", "Dismiss")}</button>
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <a class="btn btn-primary btn-sm" href="${esc(state.lastCreatedSlip.zaloUrl)}" target="_blank" rel="noopener">Zalo 0973 030 110</a>
                    <a class="btn btn-secondary btn-sm" href="${esc(state.lastCreatedSlip.smsUrl)}">${t("Gửi SMS", "Send SMS")}</a>
                    <a class="btn btn-outline btn-sm" href="${esc(state.lastCreatedSlip.mailUrl)}">${t("Gửi Email", "Send Email")}</a>
                    <button class="btn btn-tonal btn-sm" id="copySlipBtn">${t("Sao chép nội dung", "Copy slip")}</button>
                  </div>
                </div>`
              : ""
          }
          <div class="booking-layout">
            <form class="card form-card" id="bookingForm">
              <div>
                <h3 class="form-step-title">${t("1. Chọn hạng phòng", "1. Select room type")}</h3>
                <div class="field">
                  <select id="bRoomSelect">
                    ${DATA.rooms
                      .map((raw) => {
                        const r = roomObj(raw);
                        return `<option value="${esc(r.id)}" ${r.id === state.bookingRoomId ? "selected" : ""}>${esc(r.name)} — ${formatVnd(r.pricePerNightVnd)}${t("/đêm", "/night")}</option>`;
                      })
                      .join("")}
                  </select>
                </div>
              </div>

              <div>
                <h3 class="form-step-title">${t("2. Ngày nhận phòng & Số khách", "2. Dates & Guests")}</h3>
                <div class="field-grid">
                  <div class="field">
                    <label for="bCheckIn">${t("Ngày nhận phòng", "Check-in")}</label>
                    <input type="date" id="bCheckIn" value="${esc(state.checkIn)}" />
                  </div>
                  <div class="field">
                    <label for="bCheckOut">${t("Ngày trả phòng", "Check-out")}</label>
                    <input type="date" id="bCheckOut" value="${esc(state.checkOut)}" />
                  </div>
                  <div class="field">
                    <label for="bAdults">${t("Người lớn (12+)", "Adults (12+)")}</label>
                    <input type="number" id="bAdults" min="1" max="12" value="${state.adults}" />
                  </div>
                  <div class="field">
                    <label for="bChildren">${t("Trẻ em (<12)", "Children (<12)")}</label>
                    <input type="number" id="bChildren" min="0" max="8" value="${state.children}" />
                  </div>
                </div>
              </div>

              <div>
                <h3 class="form-step-title">${t("3. Dịch vụ cộng thêm (Tùy chọn)", "3. Optional services")}</h3>
                <div style="display:flex; flex-direction:column; gap:8px;">
                  ${DATA.addOnServices
                    .map((raw) => {
                      const a = addOnObj(raw);
                      const checked = state.selectedAddOns.has(a.id);
                      return `
                        <label class="addon-item ${checked ? "checked" : ""}">
                          <span class="addon-left">
                            <input type="checkbox" data-addon="${esc(a.id)}" ${checked ? "checked" : ""} />
                            <span>
                              <strong style="font-size:13.5px; display:block;">${esc(a.title)}</strong>
                              <span style="font-size:12px; opacity:0.85;">${esc(a.description)}</span>
                            </span>
                          </span>
                          <strong style="font-size:13px; white-space:nowrap;">${formatVnd(a.priceVnd)} ${esc(a.unitLabel)}</strong>
                        </label>
                      `;
                    })
                    .join("")}
                </div>
              </div>

              <div>
                <h3 class="form-step-title">${t("4. Thông tin liên hệ", "4. Contact details")}</h3>
                <div class="field-grid">
                  <div class="field">
                    <label for="bName">${t("Họ và tên *", "Full name *")}</label>
                    <input type="text" id="bName" required value="${esc(state.guestName)}" placeholder="${t("Nguyễn Văn A", "Your full name")}" />
                  </div>
                  <div class="field">
                    <label for="bPhone">${t("Số điện thoại / Zalo *", "Phone / Zalo *")}</label>
                    <input type="tel" id="bPhone" required value="${esc(state.guestPhone)}" placeholder="09xx xxx xxx" />
                  </div>
                </div>
                <div class="field" style="margin-top:12px;">
                  <label for="bEmail">${t("Email (không bắt buộc)", "Email (optional)")}</label>
                  <input type="email" id="bEmail" value="${esc(state.guestEmail)}" placeholder="email@example.com" />
                </div>
                <div class="field" style="margin-top:12px;">
                  <label for="bNote">${t("Ghi chú thêm", "Special requests")}</label>
                  <textarea id="bNote" rows="2" placeholder="${t("Nhận phòng sớm, ăn chay, thuê xe máy...", "Early check-in, motorbike...")}">${esc(state.guestNote)}</textarea>
                </div>
              </div>

              <button type="submit" class="btn btn-primary" style="width:100%;">${t("Tạo phiếu đặt phòng", "Create booking slip")}</button>
            </form>

            <aside class="card summary-card">
              <p class="eyebrow">${t("Tạm tính chi phí", "Cost summary")}</p>
              <h3 class="section-title" style="font-size:22px;">${esc(room.name)}</h3>
              <div style="font-size:13px; color:var(--text-muted);">
                ${esc(state.checkIn)} → ${esc(state.checkOut)} &bull; ${nights} ${t("đêm", "nights")} &bull; ${state.adults} ${t("người lớn", "adults")}${state.children ? `, ${state.children} ${t("trẻ em", "kids")}` : ""}
              </div>
              <div class="summary-line">
                <span>${t("Tiền phòng", "Room total")} (${nights}×)</span>
                <strong>${formatVnd(roomSubtotal)}</strong>
              </div>
              <div class="summary-line">
                <span>${t("Dịch vụ cộng thêm", "Add-ons")}</span>
                <strong>${formatVnd(addOnsSubtotal)}</strong>
              </div>
              <div class="summary-line summary-total">
                <span>${t("Tổng dự kiến", "Estimated total")}</span>
                <span>${formatVnd(grandTotal)}</span>
              </div>
              <p style="font-size:12px; color:var(--text-muted); margin:4px 0 0;">
                ${t(
                  "Chian Homestay chỉ nhận đặt cọc qua Zalo 0973 030 110 hoặc KiotViet chính thức. Hỗ trợ Video Call xem phòng trước khi cọc.",
                  "Deposits are accepted only via official Zalo (0973 030 110) or KiotViet portal. Video calls available anytime."
                )}
              </p>
              <a class="btn btn-secondary btn-sm" href="${esc(DATA.meta.kiotVietUrl)}" target="_blank" rel="noopener">${t("Thanh toán ngay qua KiotViet ↗", "Pay now via KiotViet ↗")}</a>
            </aside>
          </div>

          ${
            state.savedSlips.length
              ? `<div class="section-block">
                  <p class="eyebrow">${t("Lưu trên trình duyệt", "Saved locally")}</p>
                  <h3 class="section-title" style="font-size:22px; margin-bottom:12px;">${t("Phiếu đặt phòng gần đây", "Recent booking slips")}</h3>
                  <div style="display:flex; flex-direction:column; gap:10px;">
                    ${state.savedSlips
                      .slice(0, 5)
                      .map(
                        (s) => `
                        <div class="recent-slip">
                          <div>
                            <strong>${esc(s.code)}</strong> &bull; ${esc(s.roomName)}<br/>
                            <span style="font-size:12.5px; color:var(--text-muted);">${esc(s.guestName)} (${esc(s.guestPhone)}) &bull; ${esc(s.checkIn)} → ${esc(s.checkOut)}</span>
                          </div>
                          <strong style="color:var(--primary);">${formatVnd(s.total)}</strong>
                        </div>`
                      )
                      .join("")}
                  </div>
                </div>`
              : ""
          }
          `
      }
    `;

    el.querySelectorAll("[data-btab]").forEach((btn) => {
      btn.onclick = () => {
        state.bookingTab = btn.getAttribute("data-btab");
        renderBooking();
      };
    });
    const sw = el.querySelector("#switchQuickBtn");
    if (sw) sw.onclick = () => { state.bookingTab = "quick"; renderBooking(); };

    const form = el.querySelector("#bookingForm");
    if (form) {
      el.querySelector("#bRoomSelect").onchange = (e) => { state.bookingRoomId = e.target.value; renderBooking(); };
      el.querySelector("#bCheckIn").onchange = (e) => { state.checkIn = e.target.value; renderBooking(); };
      el.querySelector("#bCheckOut").onchange = (e) => { state.checkOut = e.target.value; renderBooking(); };
      el.querySelector("#bAdults").onchange = (e) => { state.adults = Math.max(1, Number(e.target.value) || 1); renderBooking(); };
      el.querySelector("#bChildren").onchange = (e) => { state.children = Math.max(0, Number(e.target.value) || 0); renderBooking(); };
      el.querySelectorAll("[data-addon]").forEach((cb) => {
        cb.onchange = () => {
          const id = cb.getAttribute("data-addon");
          if (cb.checked) state.selectedAddOns.add(id);
          else state.selectedAddOns.delete(id);
          renderBooking();
        };
      });
      el.querySelector("#bName").oninput = (e) => { state.guestName = e.target.value; };
      el.querySelector("#bPhone").oninput = (e) => { state.guestPhone = e.target.value; };
      el.querySelector("#bEmail").oninput = (e) => { state.guestEmail = e.target.value; };
      el.querySelector("#bNote").oninput = (e) => { state.guestNote = e.target.value; };

      form.onsubmit = (e) => {
        e.preventDefault();
        if (!state.guestName.trim() || !state.guestPhone.trim()) return;
        const code = "CH-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        const addOnNames = DATA.addOnServices
          .filter((a) => state.selectedAddOns.has(a.id))
          .map((a) => addOnObj(a).title)
          .join(", ");
        const summaryText =
          `[Chian Homes Booking ${code}]\n` +
          `Hạng phòng: ${room.name}\n` +
          `Ngày: ${state.checkIn} -> ${state.checkOut} (${nights} đêm)\n` +
          `Khách: ${state.adults} người lớn, ${state.children} trẻ em\n` +
          (addOnNames ? `Dịch vụ: ${addOnNames}\n` : "") +
          `Tổng tạm tính: ${formatVnd(grandTotal)}\n` +
          `Liên hệ: ${state.guestName.trim()} - ${state.guestPhone.trim()}` +
          (state.guestEmail.trim() ? ` (${state.guestEmail.trim()})` : "") +
          (state.guestNote.trim() ? `\nGhi chú: ${state.guestNote.trim()}` : "");

        const slip = {
          code,
          roomName: room.name,
          checkIn: state.checkIn,
          checkOut: state.checkOut,
          guestName: state.guestName.trim(),
          guestPhone: state.guestPhone.trim(),
          total: grandTotal,
          summaryText,
          zaloUrl: DATA.meta.zaloUrl,
          smsUrl: `sms:${DATA.meta.hotlineTel}?body=${encodeURIComponent(summaryText)}`,
          mailUrl: `mailto:${DATA.meta.email}?subject=${encodeURIComponent("Đặt phòng Chian Homes " + code)}&body=${encodeURIComponent(summaryText)}`,
        };
        state.lastCreatedSlip = slip;
        state.savedSlips = [slip, ...state.savedSlips].slice(0, 12);
        saveJson("chian_slips", state.savedSlips);
        renderBooking();
      };
    }

    const dis = el.querySelector("#dismissSlipBtn");
    if (dis) dis.onclick = () => { state.lastCreatedSlip = null; renderBooking(); };
    const cp = el.querySelector("#copySlipBtn");
    if (cp && state.lastCreatedSlip) {
      cp.onclick = async () => {
        try {
          await navigator.clipboard.writeText(state.lastCreatedSlip.summaryText);
          cp.textContent = t("Đã sao chép ✓", "Copied ✓");
        } catch {
          /* ignore */
        }
      };
    }
  }

  // ---------- 5. VIETNAM HISTORY (Clean: no Vàng Son references) ----------
  function renderHistory() {
    const el = document.getElementById("tab-history");
    const H = DATA.history;

    const eraLabel = (g) => {
      if (g === "ALL") return t("Tất cả", "All");
      if (g === "ANCIENT") return t("Dựng nước", "Founding");
      if (g === "MEDIEVAL") return t("Trung đại", "Dynasties");
      return t("Cận – Hiện đại", "Modern");
    };
    const regionLabel = (r) => {
      if (r === "ALL") return t("Tất cả", "All");
      if (r === "HOA_LU") return t("Hoa Lư – NB", "Hoa Lu – NB");
      if (r === "NORTH") return t("Miền Bắc", "North");
      if (r === "CENTRAL") return t("Miền Trung", "Central");
      return t("Miền Nam", "South");
    };
    const srcTagLabel = (s) => {
      if (s === "OFFICIAL_HISTORY") return t("Chính sử", "Official History");
      if (s === "ANECDOTE") return t("Giai thoại", "Anecdote");
      return t("Truyền thuyết", "Legend");
    };

    let bodyHtml = "";
    if (state.historySubTab === "timeline") {
      const items =
        state.historyEra === "ALL" ? H.chapters : H.chapters.filter((c) => c.eraGroup === state.historyEra);
      bodyHtml = `
        <div class="chip-row" style="margin-bottom:16px;">
          ${["ALL", "ANCIENT", "MEDIEVAL", "MODERN"]
            .map((e) => `<button class="chip ${state.historyEra === e ? "active" : ""}" data-hera="${e}">${eraLabel(e)}</button>`)
            .join("")}
        </div>
        <div class="grid-3">
          ${items
            .map(
              (c) => `
              <article class="card chapter-card ${c.highlightHoaLu ? "hoa-lu-highlight" : ""}" data-open-chapter="${esc(c.id)}">
                <div class="history-card-img">
                  <img src="${esc(c.image)}" alt="${esc(isEn() ? c.titleEn : c.titleVi)}" loading="lazy" />
                  <span class="badge branch-img-badge">${esc(c.orderLabel)} &bull; ${esc(c.yearSpan)}</span>
                  ${c.highlightHoaLu ? `<span class="badge badge-gold branch-img-badge" style="left:auto; right:12px;">★ Hoa Lư</span>` : ""}
                </div>
                <div class="history-card-body">
                  <h3 class="branch-title" style="font-size:17.5px;">${esc(isEn() ? c.titleEn : c.titleVi)}</h3>
                  <p style="margin:0; font-size:12px; color:var(--secondary); font-weight:600;">${esc(isEn() ? c.capitalEn : c.capitalVi)}</p>
                  <p style="margin:4px 0 0; font-size:13px; color:var(--text-muted);">${esc(isEn() ? c.summaryEn : c.summaryVi)}</p>
                </div>
              </article>`
            )
            .join("")}
        </div>
      `;
    } else if (state.historySubTab === "figures") {
      bodyHtml = `
        <div class="grid-3">
          ${H.figures
            .map(
              (f) => `
              <article class="card chapter-card ${f.highlightHoaLu ? "hoa-lu-highlight" : ""}" data-open-figure="${esc(f.id)}">
                <div class="history-card-img">
                  <img src="${esc(f.image)}" alt="${esc(isEn() ? f.nameEn : f.nameVi)}" loading="lazy" />
                  <span class="badge branch-img-badge ${f.sourceTag === "OFFICIAL_HISTORY" ? "badge-olive" : "badge-secondary"}">${esc(srcTagLabel(f.sourceTag))}</span>
                </div>
                <div class="history-card-body">
                  <h3 class="branch-title" style="font-size:17.5px;">${esc(isEn() ? f.nameEn : f.nameVi)}</h3>
                  <p style="margin:0; font-size:12px; color:var(--secondary); font-weight:600;">${esc(isEn() ? f.dynastyEn : f.dynastyVi)} &bull; ${esc(f.years)}</p>
                  <p style="margin:4px 0 0; font-size:13px; color:var(--text-muted);">${esc(isEn() ? f.roleEn : f.roleVi)}</p>
                </div>
              </article>`
            )
            .join("")}
        </div>
      `;
    } else if (state.historySubTab === "heritage") {
      const items =
        state.historyRegion === "ALL" ? H.sites : H.sites.filter((s) => s.region === state.historyRegion);
      bodyHtml = `
        <div class="chip-row" style="margin-bottom:16px;">
          ${["ALL", "HOA_LU", "NORTH", "CENTRAL", "SOUTH"]
            .map((r) => `<button class="chip ${state.historyRegion === r ? "active" : ""}" data-hreg="${r}">${regionLabel(r)}</button>`)
            .join("")}
        </div>
        <div class="grid-3">
          ${items
            .map(
              (s) => `
              <article class="card chapter-card ${s.region === "HOA_LU" ? "hoa-lu-highlight" : ""}" data-open-site="${esc(s.id)}">
                <div class="history-card-img">
                  <img src="${esc(s.image)}" alt="${esc(isEn() ? s.nameEn : s.nameVi)}" loading="lazy" />
                  <span class="badge branch-img-badge">${esc(regionLabel(s.region))}</span>
                  ${s.isNationalTreasure ? `<span class="badge badge-gold branch-img-badge" style="left:auto; right:12px;">${t("Bảo vật QG", "Treasure")}</span>` : ""}
                </div>
                <div class="history-card-body">
                  <h3 class="branch-title" style="font-size:17.5px;">${esc(isEn() ? s.nameEn : s.nameVi)}</h3>
                  <p style="margin:0; font-size:12px; color:var(--secondary); font-weight:600;">${esc(isEn() ? s.locationEn : s.locationVi)}</p>
                  <p style="margin:4px 0 0; font-size:13px; color:var(--text-muted);">${esc(isEn() ? s.descriptionEn : s.descriptionVi)}</p>
                </div>
              </article>`
            )
            .join("")}
        </div>
      `;
    } else {
      const total = H.quiz.length;
      if (state.quizFinished) {
        bodyHtml = `
          <div class="card quiz-box" style="text-align:center;">
            <p class="eyebrow">${t("Hoàn thành trắc nghiệm", "Quiz complete")}</p>
            <h2 class="section-title" style="font-size:36px; margin:8px 0;">${state.quizScore} / ${total}</h2>
            <p style="color:var(--text-muted); margin-bottom:20px;">
              ${
                state.quizScore >= Math.ceil(total * 0.8)
                  ? t("Xuất sắc! Bạn rất am hiểu lịch sử Việt Nam & Cố đô Hoa Lư.", "Outstanding! You know Vietnamese & Hoa Lu history deeply.")
                  : t("Làm tốt lắm! Thử lại để chinh phục điểm tối đa nhé.", "Great try! Play again to aim for a perfect score.")
              }
            </p>
            <button class="btn btn-primary" id="quizRestartBtn">${t("Làm lại từ đầu", "Restart quiz")}</button>
          </div>
        `;
      } else {
        const q = H.quiz[state.quizIndex];
        const opts = isEn() ? q.optionsEn : q.optionsVi;
        bodyHtml = `
          <div class="card quiz-box">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:12.5px; color:var(--text-muted);">
              <strong>${t(`Câu ${state.quizIndex + 1} / ${total}`, `Question ${state.quizIndex + 1} / ${total}`)}</strong>
              <span>${t("Điểm:", "Score:")} <strong>${state.quizScore}</strong></span>
            </div>
            <h3 class="section-title" style="font-size:21px; margin-bottom:16px;">${esc(isEn() ? q.questionEn : q.questionVi)}</h3>
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${opts
                .map((opt, idx) => {
                  let cls = "";
                  if (state.quizSelected !== null) {
                    if (idx === q.correctIndex) cls = "correct";
                    else if (idx === state.quizSelected) cls = "wrong";
                  }
                  return `<button class="quiz-option ${cls}" data-qopt="${idx}" ${state.quizSelected !== null ? "disabled" : ""}>${esc(opt)}</button>`;
                })
                .join("")}
            </div>
            ${
              state.quizSelected !== null
                ? `<div style="margin-top:16px; padding:14px; border-radius:12px; background:var(--surface-mid); font-size:13.5px;">
                    <strong>${state.quizSelected === q.correctIndex ? t("✓ Chính xác!", "✓ Correct!") : t("✗ Chưa đúng", "✗ Not quite")}</strong>
                    <p style="margin:4px 0 12px; color:var(--text-muted);">${esc(isEn() ? q.explanationEn : q.explanationVi)}</p>
                    <button class="btn btn-primary btn-sm" id="quizNextBtn">${state.quizIndex + 1 < total ? t("Câu tiếp theo →", "Next question →") : t("Xem kết quả", "View score")}</button>
                  </div>`
                : ""
            }
          </div>
        `;
      }
    }

    el.innerHTML = `
      <div class="history-hero">
        <img src="assets/img/hist_den_vua_dinh.jpg" alt="Cố đô Hoa Lư" />
        <div class="history-hero-overlay"></div>
        <div class="history-hero-body">
          <p class="eyebrow" style="color:var(--gold);">${t("SỬ VIỆT • CỐ ĐÔ HOA LƯ", "VIETNAM HISTORY • HOA LU CAPITAL")}</p>
          <h1 class="page-title" style="color:#fff8f0;">${t("Hành trình ngàn năm dựng nước & giữ nước", "A thousand-year journey of heritage")}</h1>
          <p style="margin:6px 0 0; opacity:0.9; font-size:14px;">${t(
            `${H.chapters.length} hồi sử • ${H.figures.length} nhân vật • ${H.sites.length} di tích & ảnh thật`,
            `${H.chapters.length} chapters • ${H.figures.length} figures • ${H.sites.length} real heritage sites`
          )}</p>
        </div>
      </div>

      <div style="margin:20px 0 18px;">
        <div class="segmented-tabs">
          <button class="seg-btn ${state.historySubTab === "timeline" ? "active" : ""}" data-htab="timeline">${t("Dòng thời gian", "Timeline")}</button>
          <button class="seg-btn ${state.historySubTab === "figures" ? "active" : ""}" data-htab="figures">${t("Nhân vật", "Figures")}</button>
          <button class="seg-btn ${state.historySubTab === "heritage" ? "active" : ""}" data-htab="heritage">${t("Di tích & Di vật", "Heritage")}</button>
          <button class="seg-btn ${state.historySubTab === "quiz" ? "active" : ""}" data-htab="quiz">${t("Trắc nghiệm", "Quiz")}</button>
        </div>
      </div>

      ${bodyHtml}
    `;

    el.querySelectorAll("[data-htab]").forEach((btn) => {
      btn.onclick = () => { state.historySubTab = btn.getAttribute("data-htab"); renderHistory(); };
    });
    el.querySelectorAll("[data-hera]").forEach((btn) => {
      btn.onclick = () => { state.historyEra = btn.getAttribute("data-hera"); renderHistory(); };
    });
    el.querySelectorAll("[data-hreg]").forEach((btn) => {
      btn.onclick = () => { state.historyRegion = btn.getAttribute("data-hreg"); renderHistory(); };
    });
    el.querySelectorAll("[data-open-chapter]").forEach((card) => {
      card.onclick = () => openHistoryModal("chapter", card.getAttribute("data-open-chapter"));
    });
    el.querySelectorAll("[data-open-figure]").forEach((card) => {
      card.onclick = () => openHistoryModal("figure", card.getAttribute("data-open-figure"));
    });
    el.querySelectorAll("[data-open-site]").forEach((card) => {
      card.onclick = () => openHistoryModal("site", card.getAttribute("data-open-site"));
    });
    el.querySelectorAll("[data-qopt]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute("data-qopt"));
        state.quizSelected = idx;
        if (idx === H.quiz[state.quizIndex].correctIndex) state.quizScore += 1;
        renderHistory();
      };
    });
    const nextBtn = el.querySelector("#quizNextBtn");
    if (nextBtn) {
      nextBtn.onclick = () => {
        if (state.quizIndex + 1 < H.quiz.length) {
          state.quizIndex += 1;
          state.quizSelected = null;
        } else {
          state.quizFinished = true;
        }
        renderHistory();
      };
    }
    const restartBtn = el.querySelector("#quizRestartBtn");
    if (restartBtn) {
      restartBtn.onclick = () => {
        state.quizIndex = 0;
        state.quizSelected = null;
        state.quizScore = 0;
        state.quizFinished = false;
        renderHistory();
      };
    }
  }

  function openHistoryModal(type, id) {
    const H = DATA.history;
    const modalBody = document.getElementById("detailModalContent");
    if (type === "chapter") {
      const c = H.chapters.find((x) => x.id === id);
      if (!c) return;
      modalBody.innerHTML = `
        <div class="carousel-wrap"><img src="${esc(c.image)}" alt="${esc(isEn() ? c.titleEn : c.titleVi)}" /></div>
        <div class="modal-body" style="padding-top:20px;">
          <p class="eyebrow">${esc(c.orderLabel)} &bull; ${esc(c.yearSpan)} &bull; ${esc(isEn() ? c.capitalEn : c.capitalVi)}</p>
          <h2 class="section-title">${esc(isEn() ? c.titleEn : c.titleVi)}</h2>
          <p style="margin:12px 0; color:var(--text-muted);">${esc(isEn() ? c.storyEn : c.storyVi)}</p>
          <div class="grid-2" style="margin-top:14px;">
            <div class="card" style="padding:14px; background:var(--surface-mid);">
              <div class="eyebrow">${t("Việt Nam", "Vietnam")}</div>
              <div style="font-size:13.5px;">${esc(isEn() ? c.vietnamEventEn : c.vietnamEventVi)}</div>
            </div>
            <div class="card" style="padding:14px; background:var(--surface-mid);">
              <div class="eyebrow">${t("Thế giới cùng thời", "World context")}</div>
              <div style="font-size:13.5px;">${esc(isEn() ? c.worldEventEn : c.worldEventVi)}</div>
            </div>
          </div>
        </div>
      `;
    } else if (type === "figure") {
      const f = H.figures.find((x) => x.id === id);
      if (!f) return;
      modalBody.innerHTML = `
        <div class="carousel-wrap"><img src="${esc(f.image)}" alt="${esc(isEn() ? f.nameEn : f.nameVi)}" /></div>
        <div class="modal-body" style="padding-top:20px;">
          <p class="eyebrow">${esc(isEn() ? f.dynastyEn : f.dynastyVi)} &bull; ${esc(f.years)}</p>
          <h2 class="section-title">${esc(isEn() ? f.nameEn : f.nameVi)}</h2>
          <p style="font-weight:600; color:var(--secondary); margin:6px 0 12px;">${esc(isEn() ? f.roleEn : f.roleVi)}</p>
          <p style="margin:0 0 14px; color:var(--text-muted);">${esc(isEn() ? f.bioEn : f.bioVi)}</p>
          <div class="card" style="padding:12px 14px; background:var(--surface-mid); font-size:13px;">
            <strong>${t("Ghi chú sử liệu:", "Historical note:")}</strong> ${esc(isEn() ? f.sourceNoteEn : f.sourceNoteVi)}
          </div>
        </div>
      `;
    } else {
      const s = H.sites.find((x) => x.id === id);
      if (!s) return;
      modalBody.innerHTML = `
        <div class="carousel-wrap"><img src="${esc(s.image)}" alt="${esc(isEn() ? s.nameEn : s.nameVi)}" /></div>
        <div class="modal-body" style="padding-top:20px;">
          <p class="eyebrow">${esc(isEn() ? s.locationEn : s.locationVi)} &bull; ${esc(isEn() ? s.periodEn : s.periodVi)}</p>
          <h2 class="section-title">${esc(isEn() ? s.nameEn : s.nameVi)}</h2>
          <p style="margin:12px 0; color:var(--text-muted);">${esc(isEn() ? s.descriptionEn : s.descriptionVi)}</p>
          <div class="card" style="padding:12px 14px; background:var(--tertiary-container); color:var(--on-tertiary-container); font-size:13px;">
            <strong>${t("Gợi ý tham quan:", "Observation tip:")}</strong> ${esc(isEn() ? s.observationTipEn : s.observationTipVi)}
          </div>
        </div>
      `;
    }
    openModal();
  }

  // ---------- 6. CONTACT & INTERACTIVE NINH BINH MAP ----------
  function mercY(lat) {
    const rad = (lat * Math.PI) / 180;
    return Math.log(Math.tan(rad) + 1 / Math.cos(rad));
  }

  function projectPct(bounds, lat, lng) {
    const x = ((lng - bounds.lngWest) / (bounds.lngEast - bounds.lngWest)) * 100;
    const myN = mercY(bounds.latNorth);
    const myS = mercY(bounds.latSouth);
    const y = ((myN - mercY(lat)) / (myN - myS)) * 100;
    return { x, y };
  }

  function inBounds(bounds, lat, lng) {
    return lat >= bounds.latSouth && lat <= bounds.latNorth && lng >= bounds.lngWest && lng <= bounds.lngEast;
  }

  function renderContact() {
    const el = document.getElementById("tab-contact");
    const spots = DATA.ninhBinhSpots;
    const selectedSpot = spots.find((s) => s.id === state.selectedSpotId) || spots[0];
    const originObj = DATA.maps.origins.find((o) => o.id === state.mapOrigin) || DATA.maps.origins[0];

    // Auto-switch to overview if selected spot is outside Hoa Lu zoom bounds
    const hoaluBounds = DATA.maps.hoalu;
    const effectiveMode =
      state.mapMode === "hoalu" && !inBounds(hoaluBounds, selectedSpot.lat, selectedSpot.lng)
        ? "overview"
        : state.mapMode;
    const bounds = effectiveMode === "overview" ? DATA.maps.overview : DATA.maps.hoalu;

    const visibleSpots =
      state.mapCategory === "ALL" ? spots : spots.filter((s) => s.category === state.mapCategory);

    const originPt = projectPct(bounds, originObj.lat, originObj.lng);
    const spotPt = projectPct(bounds, selectedSpot.lat, selectedSpot.lng);
    const selKm = spotDistanceKm(selectedSpot, originObj.id);
    const selMin = minutesEst(selKm);
    const dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${originObj.lat},${originObj.lng}&destination=${selectedSpot.lat},${selectedSpot.lng}&travelmode=driving`;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <p class="eyebrow">${t("Giới thiệu & Liên hệ", "About & Contact")}</p>
          <h1 class="page-title">${t("Chian Homes Ninh Bình", "Chian Homes Ninh Binh")}</h1>
        </div>
      </div>

      <!-- Brand Card (NO "Câu chuyện của Chian Homes", matching Android app) -->
      <div class="card brand-contact-card">
        <div class="brand-contact-left">
          <img src="${esc(DATA.meta.logoWordmark)}" alt="Chian Homes" class="brand-contact-logo" />
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <a href="tel:${esc(DATA.meta.hotlineTel)}" class="btn btn-primary">📞 ${esc(DATA.meta.hotlineDisplay)}</a>
          <a href="${esc(DATA.meta.zaloUrl)}" target="_blank" rel="noopener" class="btn btn-secondary">Zalo</a>
          <a href="mailto:${esc(DATA.meta.email)}" class="btn btn-outline">✉ ${esc(DATA.meta.email)}</a>
          <a href="${esc(DATA.meta.websiteUrl)}" target="_blank" rel="noopener" class="btn btn-tonal">chianhomes.com ↗</a>
        </div>
      </div>

      <!-- Branch Locations -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Hệ thống cơ sở Chian", "Our locations")}</p>
            <h2 class="section-title">${t("Bản đồ & Chỉ đường", "Maps & Directions")}</h2>
          </div>
        </div>
        <div class="grid-3">
          ${DATA.branches
            .map((raw) => {
              const b = branchObj(raw);
              return `
                <article class="card" style="padding:18px; display:flex; flex-direction:column; gap:8px;">
                  <div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">
                    <h3 class="branch-title" style="font-size:18px;">${esc(b.name)}</h3>
                    ${b.isComingSoon ? `<span class="badge badge-coming-soon">${t("Sắp mở", "Soon")}</span>` : ""}
                  </div>
                  <p class="branch-meta">📍 ${esc(b.address)}</p>
                  <p style="margin:0; font-size:12.5px; color:var(--text-muted);">${t("Nhận phòng 14:00 • Trả phòng 12:00", "Check-in 14:00 • Check-out 12:00")}</p>
                  <div style="margin-top:auto; padding-top:8px;">
                    <a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}">${t("Chỉ đường trên Google Maps ↗", "Directions on Google Maps ↗")}</a>
                  </div>
                </article>`;
            })
            .join("")}
        </div>
      </div>

      <!-- Famous Attractions in Ninh Binh + Interactive Real Topo Map -->
      <div class="section-block" id="ninh-binh-guide">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Cẩm nang du lịch • 13 địa điểm", "Travel guide • 13 spots")}</p>
            <h2 class="section-title">${t("Các địa điểm nổi tiếng tại Ninh Bình", "Famous Attractions in Ninh Binh")}</h2>
          </div>
          <div class="segmented-tabs">
            <button class="seg-btn ${effectiveMode === "hoalu" ? "active" : ""}" data-mapmode="hoalu">${t("Hoa Lư & lân cận", "Hoa Lu zoom")}</button>
            <button class="seg-btn ${effectiveMode === "overview" ? "active" : ""}" data-mapmode="overview">${t("Toàn tỉnh Ninh Bình", "Full province")}</button>
          </div>
        </div>

        <div class="card map-card">
          <div class="map-viewport" id="mapViewport" style="aspect-ratio:${bounds.aspectRatio};">
            <div class="map-stage ${state.mapZoom > 1 ? "zoomed" : ""}" id="mapStage" style="transform: translate(${state.mapPanX}px, ${state.mapPanY}px) scale(${state.mapZoom});">
              <img src="${esc(bounds.image)}" alt="Bản đồ Ninh Bình" draggable="false" />
              <svg class="map-route-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="${originPt.x}" y1="${originPt.y}" x2="${spotPt.x}" y2="${spotPt.y}" stroke="#c0392b" stroke-width="${Math.max(0.32, 0.65 / Math.sqrt(state.mapZoom))}" stroke-dasharray="1.8 1.2" />
              </svg>
              ${spots
                .filter((s) => inBounds(bounds, s.lat, s.lng))
                .map((s) => {
                  const pt = projectPct(bounds, s.lat, s.lng);
                  const active = s.id === selectedSpot.id;
                  return `
                    <button class="map-pin ${active ? "active" : ""}" style="left:${pt.x}%; top:${pt.y}%;" data-pin-spot="${esc(s.id)}" title="${esc(s.nameVi)}">
                      <span class="pin-dot spot ${active ? "active" : ""}"></span>
                      <span class="pin-label">${esc(SHORT_PIN_LABELS[s.id] || s.nameVi)}</span>
                    </button>`;
                })
                .join("")}
              ${DATA.maps.origins
                .filter((o) => inBounds(bounds, o.lat, o.lng))
                .map((o) => {
                  const pt = projectPct(bounds, o.lat, o.lng);
                  const cls = o.id === "CHIAN_1" ? "origin-c1" : o.id === "CHIAN_2" ? "origin-c2" : "origin-ch";
                  return `
                    <button class="map-pin origin ${o.id === originObj.id ? "active" : ""}" style="left:${pt.x}%; top:${pt.y}%;" data-pin-origin="${esc(o.id)}" title="${esc(o.shortVi)}">
                      <span class="pin-dot ${cls}">${esc(o.code)}</span>
                      <span class="pin-label">${esc(o.code)}</span>
                    </button>`;
                })
                .join("")}
            </div>
            <div class="map-zoom-controls" aria-label="Map zoom controls">
              <button type="button" class="map-zoom-btn" id="mapZoomIn" title="${t("Phóng to", "Zoom in")}" ${state.mapZoom >= 3 ? "disabled" : ""}>+</button>
              <button type="button" class="map-zoom-btn" id="mapZoomOut" title="${t("Thu nhỏ", "Zoom out")}" ${state.mapZoom <= 1 ? "disabled" : ""}>−</button>
              ${
                state.mapZoom > 1
                  ? `<button type="button" class="map-zoom-btn reset" id="mapZoomReset" title="${t("Đặt lại thu phóng", "Reset zoom")}">${Math.round(state.mapZoom * 100)}%</button>`
                  : ""
              }
            </div>
            <span class="map-attribution">© Esri &bull; OpenStreetMap</span>
          </div>

          <!-- Origin comparison strip -->
          <div class="origin-compare-strip">
            ${DATA.maps.origins
              .map((o) => {
                const km = spotDistanceKm(selectedSpot, o.id);
                const min = minutesEst(km);
                return `
                  <button class="origin-compare-box ${o.id === originObj.id ? "active" : ""}" data-select-origin="${esc(o.id)}">
                    <div style="font-size:11.5px; font-weight:700; opacity:0.85;">${esc(o.code)} &bull; ${esc(isEn() ? o.shortEn : o.shortVi)}</div>
                    <div style="font-size:18px; font-weight:800; margin-top:2px;">${km.toFixed(1)} km <span style="font-size:12px; font-weight:600; opacity:0.8;">(~${min} ${t("phút", "min")})</span></div>
                  </button>`;
              })
              .join("")}
          </div>

          <!-- Selected Spot Detail -->
          <div class="selected-spot-panel">
            <img src="${esc(selectedSpot.image)}" alt="${esc(isEn() ? selectedSpot.nameEn : selectedSpot.nameVi)}" />
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <span class="badge badge-secondary">${esc(spotCatLabel(selectedSpot.category))}</span>
                <span class="badge badge-olive">${esc(isEn() ? selectedSpot.ticketEn : selectedSpot.ticketVi)}</span>
              </div>
              <h3 class="branch-title" style="font-size:21px;">${esc(isEn() ? selectedSpot.nameEn : selectedSpot.nameVi)}</h3>
              <p style="margin:0; font-size:13.5px; color:var(--text-muted);">${esc(isEn() ? selectedSpot.descriptionEn : selectedSpot.descriptionVi)}</p>
              <div style="font-size:12.5px; color:var(--text-muted);">
                🎟 ${esc(isEn() ? selectedSpot.ticketDetailEn : selectedSpot.ticketDetailVi)} &bull; 🕒 ${esc(isEn() ? selectedSpot.openHoursEn : selectedSpot.openHoursVi)}
              </div>
              <div style="margin-top:6px;">
                <a href="${esc(dirUrl)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">
                  🧭 ${t(`Chỉ đường từ ${originObj.code} (${selKm.toFixed(1)} km • ~${selMin} phút) ↗`, `Directions from ${originObj.code} (${selKm.toFixed(1)} km • ~${selMin} min) ↗`)}
                </a>
              </div>
            </div>
          </div>
        </div>

        <!-- Category filter & 13 cards -->
        <div class="chip-row" style="margin:18px 0 14px;">
          ${["ALL", "HERITAGE", "NATURE", "SPIRITUAL", "CHECKIN"]
            .map(
              (c) =>
                `<button class="chip ${state.mapCategory === c ? "active" : ""}" data-spotcat="${c}">${esc(spotCatLabel(c))}</button>`
            )
            .join("")}
        </div>

        <div class="grid-3">
          ${visibleSpots
            .map((s) => {
              const km = spotDistanceKm(s, originObj.id);
              return `
                <article class="card spot-card ${s.id === selectedSpot.id ? "active" : ""}" data-pick-spot="${esc(s.id)}">
                  <div class="spot-card-img">
                    <img src="${esc(s.image)}" alt="${esc(isEn() ? s.nameEn : s.nameVi)}" loading="lazy" />
                    <span class="badge branch-img-badge ${s.isFreeEntry ? "badge-olive" : ""}">${esc(isEn() ? s.ticketEn : s.ticketVi)}</span>
                  </div>
                  <div class="spot-card-body">
                    <div style="font-size:11px; font-weight:700; color:var(--secondary); text-transform:uppercase;">
                      ${esc(spotCatLabel(s.category))} &bull; ${km.toFixed(1)} km ${t("từ", "from")} ${esc(originObj.code)}
                    </div>
                    <h4 style="margin:0; font-family:var(--font-display); font-size:17px;">${esc(isEn() ? s.nameEn : s.nameVi)}</h4>
                    <p style="margin:0; font-size:12.5px; color:var(--text-muted);">${esc(isEn() ? s.descriptionEn : s.descriptionVi)}</p>
                    <div style="font-size:11.5px; color:var(--text-muted); margin-top:auto; padding-top:4px;">🕒 ${esc(isEn() ? s.openHoursEn : s.openHoursVi)}</div>
                  </div>
                </article>`;
            })
            .join("")}
        </div>
      </div>

      <!-- Policies FAQ -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <p class="eyebrow">${t("Giải đáp nhanh", "Quick answers")}</p>
            <h2 class="section-title">${t("Chính sách lưu trú", "Stay Policies")}</h2>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${DATA.policies
            .map((raw, i) => {
              const p = policyObj(raw);
              return `
                <div class="faq-item ${i === 0 ? "open" : ""}">
                  <button class="faq-btn">
                    <span>${esc(p.question)}</span>
                    <span>▾</span>
                  </button>
                  <div class="faq-body">${esc(p.answer)}</div>
                </div>`;
            })
            .join("")}
        </div>
      </div>

      ${renderPlayStoreBanner()}
    `;

    el.querySelectorAll("[data-mapmode]").forEach((btn) => {
      btn.onclick = () => {
        state.mapMode = btn.getAttribute("data-mapmode");
        state.mapZoom = 1;
        state.mapPanX = 0;
        state.mapPanY = 0;
        // If switching to Hoa Lu zoom and current spot is outside, jump to Hang Mua
        if (state.mapMode === "hoalu" && !inBounds(DATA.maps.hoalu, selectedSpot.lat, selectedSpot.lng)) {
          state.selectedSpotId = "hang_mua";
        }
        renderContact();
      };
    });

    // Zoom In / Out / Reset + smooth drag-to-pan when zoomed
    const viewport = el.querySelector("#mapViewport");
    const stage = el.querySelector("#mapStage");
    const clampPan = (px, py, z) => {
      if (!viewport || z <= 1) return [0, 0];
      const maxX = ((viewport.clientWidth * (z - 1)) / 2);
      const maxY = ((viewport.clientHeight * (z - 1)) / 2);
      return [Math.max(-maxX, Math.min(maxX, px)), Math.max(-maxY, Math.min(maxY, py))];
    };
    const zoomInBtn = el.querySelector("#mapZoomIn");
    const zoomOutBtn = el.querySelector("#mapZoomOut");
    const zoomResetBtn = el.querySelector("#mapZoomReset");
    if (zoomInBtn) {
      zoomInBtn.onclick = () => {
        state.mapZoom = Math.min(3, +(state.mapZoom + 0.5).toFixed(2));
        [state.mapPanX, state.mapPanY] = clampPan(state.mapPanX, state.mapPanY, state.mapZoom);
        renderContact();
      };
    }
    if (zoomOutBtn) {
      zoomOutBtn.onclick = () => {
        state.mapZoom = Math.max(1, +(state.mapZoom - 0.5).toFixed(2));
        [state.mapPanX, state.mapPanY] = clampPan(state.mapPanX, state.mapPanY, state.mapZoom);
        renderContact();
      };
    }
    if (zoomResetBtn) {
      zoomResetBtn.onclick = () => {
        state.mapZoom = 1;
        state.mapPanX = 0;
        state.mapPanY = 0;
        renderContact();
      };
    }
    if (stage && viewport) {
      let dragging = false;
      let startX = 0, startY = 0, baseX = 0, baseY = 0, moved = false;
      stage.addEventListener("pointerdown", (e) => {
        if (state.mapZoom <= 1 || e.target.closest("button")) return;
        dragging = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        baseX = state.mapPanX;
        baseY = state.mapPanY;
        stage.classList.add("dragging");
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
        const [nx, ny] = clampPan(baseX + dx, baseY + dy, state.mapZoom);
        state.mapPanX = nx;
        state.mapPanY = ny;
        stage.style.transform = `translate(${nx}px, ${ny}px) scale(${state.mapZoom})`;
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        stage.classList.remove("dragging");
      };
      stage.addEventListener("pointerup", endDrag);
      stage.addEventListener("pointercancel", endDrag);
      viewport.addEventListener("wheel", (e) => {
        if (!e.ctrlKey && state.mapZoom <= 1) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.25 : -0.25;
        state.mapZoom = Math.max(1, Math.min(3, +(state.mapZoom + delta).toFixed(2)));
        [state.mapPanX, state.mapPanY] = clampPan(state.mapPanX, state.mapPanY, state.mapZoom);
        renderContact();
      }, { passive: false });
    }

    el.querySelectorAll("[data-pin-spot], [data-pick-spot]").forEach((btn) => {
      btn.onclick = () => {
        state.selectedSpotId = btn.getAttribute("data-pin-spot") || btn.getAttribute("data-pick-spot");
        renderContact();
        if (btn.hasAttribute("data-pick-spot")) {
          document.getElementById("ninh-binh-guide")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      };
    });
    el.querySelectorAll("[data-pin-origin], [data-select-origin]").forEach((btn) => {
      btn.onclick = () => {
        state.mapOrigin = btn.getAttribute("data-pin-origin") || btn.getAttribute("data-select-origin");
        renderContact();
      };
    });
    el.querySelectorAll("[data-spotcat]").forEach((btn) => {
      btn.onclick = () => { state.mapCategory = btn.getAttribute("data-spotcat"); renderContact(); };
    });
    el.querySelectorAll(".faq-btn").forEach((btn) => {
      btn.onclick = () => btn.parentElement.classList.toggle("open");
    });
  }

  // ---------- Modal & Lightbox Controls ----------
  function openModal() {
    document.getElementById("detailModal").classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    document.getElementById("detailModal").classList.remove("open");
    document.body.style.overflow = "";
  }
  function openLightbox(list, index) {
    state.lightboxList = list;
    state.lightboxIndex = index;
    updateLightbox();
    document.getElementById("lightbox").classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function updateLightbox() {
    const p = state.lightboxList[state.lightboxIndex];
    if (!p) return;
    document.getElementById("lightboxImg").src = p.image;
    document.getElementById("lightboxCaption").textContent = isEn() ? albumLabel(p.album) : p.title;
    document.getElementById("lightboxCounter").textContent = `${state.lightboxIndex + 1} / ${state.lightboxList.length}`;
  }
  function closeLightbox() {
    document.getElementById("lightbox").classList.remove("open");
    document.body.style.overflow = "";
  }

  // ---------- Boot ----------
  document.getElementById("detailModalClose").onclick = closeModal;
  document.getElementById("detailModal").onclick = (e) => {
    if (e.target.id === "detailModal") closeModal();
  };
  document.getElementById("lightboxClose").onclick = closeLightbox;
  document.getElementById("lightbox").onclick = (e) => {
    if (e.target.id === "lightbox") closeLightbox();
  };
  document.getElementById("lightboxPrev").onclick = () => {
    state.lightboxIndex = (state.lightboxIndex - 1 + state.lightboxList.length) % state.lightboxList.length;
    updateLightbox();
  };
  document.getElementById("lightboxNext").onclick = () => {
    state.lightboxIndex = (state.lightboxIndex + 1) % state.lightboxList.length;
    updateLightbox();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      closeLightbox();
    } else if (document.getElementById("lightbox").classList.contains("open")) {
      if (e.key === "ArrowLeft") document.getElementById("lightboxPrev").click();
      if (e.key === "ArrowRight") document.getElementById("lightboxNext").click();
    }
  });

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.onclick = () => switchTab(btn.getAttribute("data-tab"));
  });

  document.getElementById("langToggleBtn").onclick = () => {
    state.lang = state.lang === "vi" ? "en" : "vi";
    saveJson("chian_lang", state.lang);
    applyThemeAndLang();
    renderTab(state.activeTab);
  };

  document.getElementById("themeToggleBtn").onclick = () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    saveJson("chian_theme", state.theme);
    applyThemeAndLang();
  };

  const validTabs = ["home", "rooms", "gallery", "booking", "history", "contact"];
  const initialHash = location.hash.replace("#", "");
  applyThemeAndLang();
  switchTab(validTabs.includes(initialHash) ? initialHash : "home", false);
})();
