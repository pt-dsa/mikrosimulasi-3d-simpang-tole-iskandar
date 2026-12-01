/* ==========================================================================
   js/ui-tooltips-tour.js
   Tooltip (i) Hover/Focus WCAG 1.4.13 (2D) + Panduan Tur Interaktif (2E)
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  /* ------------------------------------------------------------------------
     1. Accessible Tooltip / Toggletip Engine (WCAG 1.4.13 Compliant)
     ------------------------------------------------------------------------ */
  function initTooltips() {
    const tipEl = document.getElementById("appTooltip");
    const tipTitle = document.getElementById("appTooltipTitle");
    const tipBody = document.getElementById("appTooltipBody");
    if (!tipEl) return;

    const hasNativePopover = typeof tipEl.showPopover === "function";
    let activeTrigger = null;
    let hideTimer = null;

    function showFor(btn) {
      if (!btn) return;
      clearTimeout(hideTimer);
      activeTrigger = btn;
      tipTitle.textContent = btn.dataset.tipTitle || "Informasi";
      tipBody.textContent = btn.dataset.tip || "";

      if (hasNativePopover) {
        try {
          tipEl.showPopover();
        } catch (e) {
          tipEl.style.display = "block";
        }
      } else {
        tipEl.classList.add(":popover-open");
        tipEl.style.display = "block";
      }

      // Smart viewport-safe positioning with auto-flip
      const rect = btn.getBoundingClientRect();
      const tw = tipEl.offsetWidth || 280;
      const th = tipEl.offsetHeight || 95;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const gap = 10;

      let left = rect.left + rect.width / 2 - tw / 2;
      left = Math.max(12, Math.min(vw - tw - 12, left));

      let top = rect.bottom + gap;
      if (top + th > vh - 12) {
        top = rect.top - th - gap;
      }
      if (top < 12) top = 12;

      tipEl.style.left = `${Math.round(left)}px`;
      tipEl.style.top = `${Math.round(top)}px`;
    }

    function hideImmediate() {
      clearTimeout(hideTimer);
      activeTrigger = null;
      if (hasNativePopover) {
        try {
          if (tipEl.matches(":popover-open")) tipEl.hidePopover();
        } catch (e) {
          tipEl.style.display = "none";
        }
      } else {
        tipEl.classList.remove(":popover-open");
        tipEl.style.display = "none";
      }
    }

    function scheduleHide() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideImmediate, 180);
    }

    // Event delegation so tooltips work inside dynamic Mini Dashboard & modals too
    document.addEventListener("pointerenter", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn) showFor(btn);
    }, true);

    document.addEventListener("pointerleave", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn && btn === activeTrigger) scheduleHide();
    }, true);

    document.addEventListener("focusin", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn) showFor(btn);
    });

    document.addEventListener("focusout", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn && btn === activeTrigger) scheduleHide();
    });

    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn) {
        e.preventDefault();
        e.stopPropagation();
        if (activeTrigger === btn) hideImmediate();
        else showFor(btn);
      } else if (!e.target?.closest?.("#appTooltip")) {
        hideImmediate();
      }
    });

    // WCAG 1.4.13 Hoverable: pointer can move onto tooltip without closing
    tipEl.addEventListener("pointerenter", () => clearTimeout(hideTimer));
    tipEl.addEventListener("pointerleave", scheduleHide);

    // WCAG 1.4.13 Dismissible via Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") hideImmediate();
    });
  }

  /* ------------------------------------------------------------------------
     2. Interactive Guided Tour (2E - Always Shown on Access: Lanjutkan / Lewati)
     ------------------------------------------------------------------------ */
  const TOUR_STEPS = [
    {
      target: "#tourTargetHeader",
      title: "Selamat Datang di Mikrosimulasi Lalu Lintas 3D",
      body: "Aplikasi visualisasi interaktif Bidang Bina Marga DPUPR Kota Depok untuk menguji kinerja koridor simpang ganda Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (jarak 261,99 m). Klik 'Lanjutkan' untuk mengikuti panduan singkat fitur utama, atau 'Lewati' untuk langsung menjelajah.",
    },
    {
      target: "#tourTargetToolbar",
      title: "Pemilihan Skenario, Tahun & Kecepatan",
      body: "Bandingkan langsung Alt 0 (Eksisting), Alt 1 (MRLL), Alt 2 Terpilih (Kanalisasi + APILL Green Wave 80 detik), hingga Alt 3 (Pelebaran Mayor) dari tahun dasar 2026 sampai 2041 pada jam puncak Pagi, Siang, atau Sore.",
    },
    {
      target: "#tourTargetCamera",
      title: "Navigasi Sudut Pandang & Preset Kamera 3D",
      body: "Pilih sudut pandang 3D Isometrik, 2D Top-Down, atau fokus ke Simpang KSU, Segmen Yogya Depok, Simpang Raden Saleh, hingga mode 'Ikuti Kendaraan' untuk melihat pergerakan kendaraan khas Depok dari dekat.",
    },
    {
      target: "#tourTargetApill",
      title: "Kontrol APILL 80 Detik & Green Wave Offset",
      body: "Uji pengaturan lampu lalu lintas terkoordinasi: Siklus 80 detik (Hijau Mayor 42d + Minor 23d + Proteksi Pejalan Kaki 5d) dengan offset gelombang hijau 22 detik agar rombongan kendaraan melintas mulus tanpa antrean balik.",
    },
    {
      target: "#tourTargetFriction",
      title: "Sensitivitas Volume, Hambatan Samping & Tema",
      body: "Simulasikan dampak angkot ngetem dan kepadatan volume menggunakan slider interaktif. Anda juga dapat mengganti tampilan antara Light Mode Neumorphism (siang cerah) dan Dark Mode (malam dengan lampu PJU) melalui tombol di kanan atas.",
    },
    {
      target: "#tourTargetTelemetry",
      title: "Telemetri Real-Time & Status Spillback",
      body: "Pantau kendaraan aktif, throughput, kecepatan rata-rata, tundaan, panjang antrean KSU/Raden Saleh, serta Tingkat Pelayanan (LOS) secara langsung. Arahkan kursor pada ikon (i) di tiap komponen kapan saja untuk penjelasan detail.",
    },
    {
      target: "#btnDashboard",
      title: "Mini Dashboard Analitik (Drawer Geser)",
      body: "Buka Mini Dashboard untuk meninjau grafik proyeksi 2026–2041 (Simpang Raden Saleh & KSU), kinerja 6 ruas jalan, arus 24 jam, kelayakan ekonomi (NPV/BCR/IRR/Sensitivitas), serta skor MCA sementara simulasi 3D tetap berjalan.",
    },
    {
      target: "#btnDataSync",
      title: "Live Auto-Update SSOT & Impor Traffic Counting",
      body: "Setiap pembaruan Excel SSOT otomatis tersinkron ke WebApp. Anda juga dapat menarik-lepas berkas CSV/JSON hasil pencacahan Traffic Counting (YOLO-OpenCV atau survei manual) langsung di browser untuk menguji arus terbaru.",
    },
    {
      target: "#btnVissimExport",
      title: "Ekspor Paket Siap-Buka PTV VISSIM",
      body: "Unduh paket ZIP siap impor untuk PTV VISSIM (.inpx XML valid + CSV profil arus & matriks belok + panduan impor) yang mencerminkan seluruh parameter skenario dan sinyal aktif Anda. Selamat mengeksplorasi!",
    },
  ];

  let tourIdx = -1;

  function initTour() {
    const dlg = document.getElementById("tourDialog");
    const spot = document.getElementById("tourSpotlight");
    const counter = document.getElementById("tourStepCounter");
    const titleEl = document.getElementById("tourStepTitle");
    const bodyEl = document.getElementById("tourStepBody");
    const dotsEl = document.getElementById("tourDots");
    const btnPrev = document.getElementById("btnTourPrev");
    const btnNext = document.getElementById("btnTourNext");
    const btnSkip = document.getElementById("btnTourSkip");
    const btnSkipTop = document.getElementById("btnTourSkipTop");
    const btnStart = document.getElementById("btnStartTour");
    if (!dlg || !spot) return;

    const hasNativePopover = typeof dlg.showPopover === "function";

    function positionTourStep(step) {
      const target = document.querySelector(step.target);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dw = dlg.offsetWidth || 360;
      const dh = dlg.offsetHeight || 220;

      if (target) {
        const r = target.getBoundingClientRect();
        const pad = 6;
        spot.hidden = false;
        spot.style.left = `${Math.max(2, r.left - pad)}px`;
        spot.style.top = `${Math.max(2, r.top - pad)}px`;
        spot.style.width = `${Math.min(vw - 4, r.width + pad * 2)}px`;
        spot.style.height = `${Math.min(vh - 4, r.height + pad * 2)}px`;

        // Place tour card near target without covering it
        let left = r.right + 16;
        let top = r.top;
        if (left + dw > vw - 14) {
          left = r.left - dw - 16;
        }
        if (left < 14) {
          left = Math.max(14, Math.min(vw - dw - 14, r.left + r.width / 2 - dw / 2));
          top = r.bottom + 16;
          if (top + dh > vh - 14) {
            top = Math.max(14, r.top - dh - 16);
          }
        }
        top = Math.max(14, Math.min(vh - dh - 14, top));
        dlg.style.left = `${Math.round(left)}px`;
        dlg.style.top = `${Math.round(top)}px`;
      } else {
        spot.hidden = true;
        dlg.style.left = `${Math.round((vw - dw) / 2)}px`;
        dlg.style.top = `${Math.round((vh - dh) / 2)}px`;
      }
    }

    function renderStep(idx) {
      if (idx < 0 || idx >= TOUR_STEPS.length) {
        stopTour();
        return;
      }
      tourIdx = idx;
      const step = TOUR_STEPS[idx];
      counter.textContent = `Langkah ${idx + 1} / ${TOUR_STEPS.length}`;
      titleEl.textContent = step.title;
      bodyEl.textContent = step.body;

      dotsEl.innerHTML = TOUR_STEPS.map((_, i) => `<span class="tour-dot ${i === idx ? "active" : ""}"></span>`).join("");
      btnPrev.hidden = idx === 0;
      btnNext.textContent = idx === 0 ? "Lanjutkan" : idx === TOUR_STEPS.length - 1 ? "Selesai" : "Lanjut";

      if (hasNativePopover) {
        try {
          if (!dlg.matches(":popover-open")) dlg.showPopover();
        } catch (e) {
          dlg.setAttribute("open", "");
        }
      } else {
        dlg.setAttribute("open", "");
        dlg.style.display = "block";
      }

      requestAnimationFrame(() => {
        positionTourStep(step);
        btnNext.focus();
      });
    }

    function startTour() {
      renderStep(0);
    }

    function stopTour() {
      tourIdx = -1;
      spot.hidden = true;
      if (hasNativePopover) {
        try {
          if (dlg.matches(":popover-open")) dlg.hidePopover();
        } catch (e) {
          dlg.removeAttribute("open");
        }
      } else {
        dlg.removeAttribute("open");
        dlg.style.display = "none";
      }
    }

    btnStart?.addEventListener("click", startTour);
    btnSkip?.addEventListener("click", stopTour);
    btnSkipTop?.addEventListener("click", stopTour);
    btnPrev?.addEventListener("click", () => renderStep(tourIdx - 1));
    btnNext?.addEventListener("click", () => {
      if (tourIdx >= TOUR_STEPS.length - 1) stopTour();
      else renderStep(tourIdx + 1);
    });

    document.addEventListener("keydown", (e) => {
      if (tourIdx < 0) return;
      if (e.key === "Escape") stopTour();
      else if (e.key === "ArrowRight") renderStep(tourIdx + 1);
      else if (e.key === "ArrowLeft" && tourIdx > 0) renderStep(tourIdx - 1);
    });

    window.addEventListener("resize", () => {
      if (tourIdx >= 0) positionTourStep(TOUR_STEPS[tourIdx]);
    });

    window.SIM3D.Tour = {
      start: startTour,
      stop: stopTour,
      isActive: () => tourIdx >= 0,
    };

    // Always show Tour Guide on user access unless ?notour=1 is explicitly set for clean automated captures
    const params = new URLSearchParams(window.location.search);
    if (params.get("notour") !== "1") {
      setTimeout(() => startTour(), 550);
    }
  }

  window.SIM3D.TooltipsTour = {
    init() {
      initTooltips();
      initTour();
    },
  };
})();
