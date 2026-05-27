/* 
  index.js - MOPH-High (นบส.สธ.) Class 7 Web App Controller
  Implements SPA routing, dynamic rendering, advanced filters, admin panel,
  loading progress sequence with randomized quotes, and Google Sheets synchronization.
*/

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. Application State & Storage
  // ==========================================

  // *** GAS URL แบบ hardcode — ทุกคนที่เปิดเว็บจะได้ URL เดียวกัน ***
  const HARDCODED_GAS_URL = "https://script.google.com/macros/s/AKfycbxzePYPPrwom1809JolVpXVKz6BDG7OugFQkV1Sd21B9MYuBeSxxZnP3lp7MUXcnSFq6A/exec";
  
  // Default Settings
  const DEFAULT_SETTINGS = {
    gasUrl: HARDCODED_GAS_URL,
    sheetUrl: "https://docs.google.com/spreadsheets/d/11Rpo-dCgqZDPAYgV6D4Wd_Y67GyAiK5uD-4MinZoSKM/edit?usp=sharing",
    driveFolderId: "1eMGC2YJdVBZocOXBjtvtZlsrC3ZOA6zO",
    adminPassword: "moph7admin"
  };

  // Load from LocalStorage or fallback to defaults
  let savedStudents, savedSchedule, savedLecturers, savedSettings, savedGalleryFolders, savedHeroSlides;
  try {
    savedStudents = JSON.parse(localStorage.getItem('moph_students'));
    if (savedStudents && !Array.isArray(savedStudents)) {
      localStorage.removeItem('moph_students');
      savedStudents = null;
    }
    
    savedSchedule = JSON.parse(localStorage.getItem('moph_schedule'));
    if (savedSchedule && !Array.isArray(savedSchedule)) {
      localStorage.removeItem('moph_schedule');
      savedSchedule = null;
    }
    
    savedLecturers = JSON.parse(localStorage.getItem('moph_lecturers'));
    if (savedLecturers && !Array.isArray(savedLecturers)) {
      localStorage.removeItem('moph_lecturers');
      savedLecturers = null;
    }
    
    savedGalleryFolders = JSON.parse(localStorage.getItem('moph_gallery_folders'));
    if (savedGalleryFolders && !Array.isArray(savedGalleryFolders)) {
      localStorage.removeItem('moph_gallery_folders');
      savedGalleryFolders = null;
    }
    
    savedHeroSlides = JSON.parse(localStorage.getItem('moph_hero_slides'));
    if (savedHeroSlides && !Array.isArray(savedHeroSlides)) {
      localStorage.removeItem('moph_hero_slides');
      savedHeroSlides = null;
    }
    
    savedSettings = JSON.parse(localStorage.getItem('moph_settings'));
  } catch (e) {
    console.error("Error reading localStorage", e);
    localStorage.removeItem('moph_students');
    localStorage.removeItem('moph_schedule');
    localStorage.removeItem('moph_lecturers');
    localStorage.removeItem('moph_gallery_folders');
    localStorage.removeItem('moph_hero_slides');
    savedStudents = null;
    savedSchedule = null;
    savedLecturers = null;
    savedGalleryFolders = null;
    savedHeroSlides = null;
  }

  // Default values for Gallery Folders & Hero Slides
  const defaultGalleryFolders = [
    { id: 1, name: "พิธีเปิดการอบรมและบรรยายพิเศษ", driveId: "1eMGC2YJdVBZocOXBjtvtZlsrC3ZOA6zO", icon: "fa-solid fa-graduation-cap", color: "#16a34a", desc: "ภาพกิจกรรมสัปดาห์แรก 18-22 พ.ค. 2569" },
    { id: 2, name: "การประเมินจิตวิทยาและบุคลิกภาพ", driveId: "1eMGC2YJdVBZocOXBjtvtZlsrC3ZOA6zO", icon: "fa-solid fa-brain", color: "#2563eb", desc: "กิจกรรมกลุ่มสัมพันธ์ 19 พ.ค. 2569" },
    { id: 3, name: "ศึกษาดูงานสัปดาห์ที่ 5 (ระยอง)", driveId: "1eMGC2YJdVBZocOXBjtvtZlsrC3ZOA6zO", icon: "fa-solid fa-bus", color: "#ca8a04", desc: "ศึกษาดูงานในพื้นที่จังหวัดระยอง" }
  ];

  const defaultHeroSlides = [
    { id: 1, url: "logo_web.png", caption: "หลักสูตร นบส.สธ. รุ่นที่ 7", subtitle: "มุ่งมั่นพัฒนาวิสัยทัศน์ผู้บริหารสาธารณสุขยุคดิจิทัล" },
    { id: 2, url: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1200", caption: "การอบรมและกิจกรรมสัมมนา", subtitle: "สร้างเครือข่ายและความร่วมมือที่เข้มแข็งทั่วประเทศ" },
    { id: 3, url: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=1200", caption: "ศึกษาดูงานและแลกเปลี่ยนความรู้", subtitle: "ยกระดับการบริหารงานสาธารณสุขในระดับภูมิภาค" }
  ];

  let state = {
    students: (Array.isArray(savedStudents) && savedStudents.length > 0) ? savedStudents : window.MOPH_DEFAULT_STUDENTS,
    schedule: (Array.isArray(savedSchedule) && savedSchedule.length > 0) ? savedSchedule : window.MOPH_DEFAULT_SCHEDULE,
    lecturers: (Array.isArray(savedLecturers) && savedLecturers.length > 0) ? savedLecturers : window.MOPH_DEFAULT_LECTURERS,
    galleryFolders: (Array.isArray(savedGalleryFolders) && savedGalleryFolders.length > 0) ? savedGalleryFolders : defaultGalleryFolders,
    heroSlides: (Array.isArray(savedHeroSlides) && savedHeroSlides.length > 0) ? savedHeroSlides : defaultHeroSlides,
    settings: (() => {
      // ถ้ามี savedSettings แต่ gasUrl ว่าง ให้ใช้ HARDCODED_GAS_URL แทนเสมอ
      const s = (savedSettings && typeof savedSettings === 'object' && savedSettings.adminPassword)
        ? savedSettings
        : DEFAULT_SETTINGS;
      if (!s.gasUrl) s.gasUrl = HARDCODED_GAS_URL;
      return s;
    })(),
  };

  let changes = {
    students: false,
    schedule: false,
    galleryFolders: false,
    heroSlides: false,
    settings: false
  };

  let hasUnsavedChanges = false;

  function updateSyncBannerWarning() {
    const syncStatusText = document.getElementById('sync-status-text');
    if (!syncStatusText) return;
    
    if (hasUnsavedChanges) {
      const pendingList = [];
      if (changes.students) pendingList.push('ทำเนียบผู้เรียน');
      if (changes.schedule) pendingList.push('ตารางเรียน');
      if (changes.galleryFolders) pendingList.push('โฟลเดอร์ภาพกิจกรรม');
      if (changes.heroSlides) pendingList.push('ภาพสไลด์หน้าแรก');
      if (changes.settings) pendingList.push('ตั้งค่าระบบ');
      
      syncStatusText.innerHTML = `<span style="color: #e67e22; font-weight: 700;"><i class="fa-solid fa-triangle-exclamation"></i> มีข้อมูลยังไม่ได้บันทึก: ${pendingList.join(', ')}</span> กรุณากดปุ่ม <strong>"ซิงค์ข้อมูลเดี๋ยวนี้"</strong> เพื่อเซฟข้อมูลขึ้น Google Sheets`;
    } else {
      if (state.settings.gasUrl) {
        syncStatusText.innerHTML = `เชื่อมต่อกับ Google Sheets สำเร็จ ลิงก์ชีต: <a href="${state.settings.sheetUrl}" target="_blank" style="color: var(--primary); font-weight:600;">เปิด Google Sheet <i class="fa-solid fa-up-right-from-square"></i></a>`;
      } else {
        syncStatusText.innerHTML = `ใช้ฐานข้อมูลระบบสำรอง (Local Storage) คุณสามารถเชื่อมต่อไปยังสเปรดชีตในเมนู "ตั้งค่าระบบ & GAS"`;
      }
    }
  }

  // Helper to convert Google Drive link to direct image download url
  function getGoogleDriveImageUrl(url) {
    if (!url) return "logo_web.png";
    url = url.trim();
    if (url === "logo_web.png") return url;
    let match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://docs.google.com/uc?export=download&id=${match[1]}`;
    }
    match = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://docs.google.com/uc?export=download&id=${match[1]}`;
    }
    return url;
  }

  // Ensure every session has summary_url, onepage_url, and lecturer_images properties
  if (Array.isArray(state.schedule)) {
    state.schedule.forEach(wk => {
      if (Array.isArray(wk.sessions)) {
        wk.sessions.forEach(sess => {
          if (!sess.hasOwnProperty('summary_url')) sess.summary_url = "-";
          if (!sess.hasOwnProperty('onepage_url')) sess.onepage_url = "-";
          if (!sess.hasOwnProperty('lecturer_images')) sess.lecturer_images = "";
        });
      }
    });
  }

  // Helper to convert Google Drive share link to preview link for embedding in iframe
  function getGoogleDriveEmbedUrl(url) {
    if (!url || url === "-") return null;
    let match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
    match = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
    if (url.includes('/preview')) {
      return url;
    }
    return url;
  }

  // Helper to split lecturer image URLs correctly, preserving base64 data URIs
  function splitLecturerImages(str) {
    if (!str) return [];
    const parts = str.split(',');
    const result = [];
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i].trim();
      if (!part) continue;
      
      // If this part is the start of a base64 data URI (e.g. data:image/jpeg;base64)
      if (part.toLowerCase().startsWith('data:') && part.toLowerCase().includes(';base64') && i + 1 < parts.length) {
        part = part + ',' + parts[i + 1].trim();
        i++; // skip next part
      }
      result.push(part);
    }
    return result;
  }

  // Helper to parse Thai date and time string to Date objects in local time
  function parseThaiDate(dayStr, timeRangeStr) {
    if (!dayStr || !timeRangeStr) return null;
    try {
      // dayStr is e.g. "วันจันทร์ที่ 18 พฤษภาคม 2569"
      const match = dayStr.match(/(\d+)\s+([ก-๙]+)\s+(\d+)/);
      if (!match) return null;
      
      const dayNum = parseInt(match[1]);
      const monthThai = match[2];
      const yearBE = parseInt(match[3]);
      const yearAD = yearBE - 543; // BE to AD (2569 -> 2026)
      
      const monthsThai = {
        "มกราคม": 0, "กุมภาพันธ์": 1, "มีนาคม": 2, "เมษายน": 3,
        "พฤษภาคม": 4, "มิถุนายน": 5, "กรกฎาคม": 6, "สิงหาคม": 7,
        "กันยายน": 8, "ตุลาคม": 9, "พฤศจิกายน": 10, "ธันวาคม": 11
      };
      
      const monthNum = monthsThai[monthThai];
      if (monthNum === undefined) return null;
      
      // timeRangeStr is e.g. "09.00 - 10.30 น."
      const cleanTime = timeRangeStr.replace(" น.", "").replace(/\s/g, "");
      const times = cleanTime.split('-');
      if (times.length !== 2) return null;
      
      const [startH, startM] = times[0].split('.').map(Number);
      const [endH, endM] = times[1].split('.').map(Number);
      
      const startDate = new Date(yearAD, monthNum, dayNum, startH, startM, 0);
      const endDate = new Date(yearAD, monthNum, dayNum, endH, endM, 0);
      
      return { startDate, endDate };
    } catch (e) {
      console.error("Error parsing Thai date/time:", dayStr, timeRangeStr, e);
      return null;
    }
  }

  // Helper to verify if a schedule session is active right now
  function isSessionCurrentlyActive(sess) {
    if (!sess.day || !sess.time) return false;
    const parsed = parseThaiDate(sess.day, sess.time);
    if (!parsed) return false;
    const now = new Date();
    return now >= parsed.startDate && now <= parsed.endDate;
  }

  // Periodic active class checker and top live notification banner drawer
  function checkActiveSession() {
    let activeSession = null;
    let activeWeekNum = null;
    
    state.schedule.forEach(wk => {
      if (wk.sessions) {
        wk.sessions.forEach(sess => {
          if (isSessionCurrentlyActive(sess)) {
            activeSession = sess;
            activeWeekNum = wk.week;
          }
        });
      }
    });
    
    const bannerIds = ['live-class-banner-home', 'live-class-banner-schedule'];
    bannerIds.forEach(id => {
      const banner = document.getElementById(id);
      if (!banner) return;
      
      if (activeSession) {
        const lecturersStr = activeSession.lecturers ? activeSession.lecturers.join(', ') : '-';
        banner.style.display = 'flex';
        banner.innerHTML = `
          <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
            <span class="live-badge-glow"><i class="fa-solid fa-circle-play"></i> กำลังเรียนอยู่ (Live)</span>
            <div style="font-weight: 600; font-size: 0.9rem; line-height: 1.4; color: white;">
              วิชา: <span style="color: var(--gold); font-weight: 700;">${activeSession.subject}</span> | วิทยากร: <span>${lecturersStr}</span> (เวลา ${activeSession.time}) ณ ${activeSession.location}
            </div>
          </div>
          <button class="btn btn-accent btn-sm btn-view-details" data-week="${activeWeekNum}" data-day="${activeSession.day}" data-time="${activeSession.time}" style="padding: 0.35rem 0.85rem; font-size: 0.75rem; border-radius: var(--radius-sm); border: none; white-space: nowrap; height: auto; cursor: pointer; box-shadow: none;">
            ดูเนื้อหา <i class="fa-solid fa-circle-chevron-right"></i>
          </button>
        `;
      } else {
        banner.style.display = 'none';
        banner.innerHTML = '';
      }
    });
  }

  // Render Week Tab Pills dynamically, appending Onsite/Online badges
  function renderWeekTabs() {
    const weekTabsNav = document.getElementById('week-tabs-nav');
    if (!weekTabsNav) return;
    
    weekTabsNav.innerHTML = '';
    
    state.schedule.forEach(wk => {
      const mode = wk.mode || (wk.week === 1 || wk.week === 10 ? "Onsite" : (wk.week === 5 ? "Onsite" : "Online"));
      const isOnline = mode.toLowerCase().includes('online');
      const modeClass = isOnline ? 'online' : 'onsite';
      const modeText = isOnline ? 'Online' : 'Onsite';
      
      const pill = document.createElement('span');
      pill.className = `week-tab-pill ${wk.week === state.activeWeek ? 'active' : ''}`;
      pill.setAttribute('data-week', wk.week);
      pill.innerHTML = `สัปดาห์ที่ ${wk.week} <span class="tab-mode-badge ${modeClass}">${modeText}</span>`;
      
      weekTabsNav.appendChild(pill);
    });
  }

  // Populate dynamic `<datalist>` values for administrative autocompletes
  function initFormAutocompleteDatalists() {
    const daysSet = new Set();
    const timesSet = new Set();
    const locationsSet = new Set();
    const lecturersSet = new Set();
    
    state.schedule.forEach(wk => {
      if (wk.sessions) {
        wk.sessions.forEach(sess => {
          if (sess.day && sess.day.trim() !== "-") daysSet.add(sess.day.trim());
          if (sess.time && sess.time.trim() !== "-") timesSet.add(sess.time.trim());
          if (sess.location && sess.location.trim() !== "-") locationsSet.add(sess.location.trim());
          if (sess.lecturers) {
            sess.lecturers.forEach(l => {
              if (l && l.trim() !== "-") lecturersSet.add(l.trim());
            });
          }
        });
      }
    });
    
    state.lecturers.forEach(l => {
      if (l.name && l.name.trim() !== "-") lecturersSet.add(l.name.trim());
    });
    
    const populateDatalist = (id, items) => {
      const dl = document.getElementById(id);
      if (dl) {
        dl.innerHTML = '';
        Array.from(items).sort().forEach(item => {
          const opt = document.createElement('option');
          opt.value = item;
          dl.appendChild(opt);
        });
      }
    };
    
    populateDatalist('datalist-course-days', daysSet);
    populateDatalist('datalist-course-times', timesSet);
    populateDatalist('datalist-course-locations', locationsSet);
    populateDatalist('datalist-course-lecturers', lecturersSet);
  }

  // Helper to split lecturer image URLs correctly, preserving base64 data URIs
  function splitLecturerImages(str) {
    if (!str) return [];
    const parts = str.split(',');
    const result = [];
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i].trim();
      if (!part) continue;
      
      // If this part is the start of a base64 data URI (e.g. data:image/jpeg;base64)
      if (part.toLowerCase().startsWith('data:') && part.toLowerCase().includes(';base64') && i + 1 < parts.length) {
        part = part + ',' + parts[i + 1].trim();
        i++; // skip next part
      }
      result.push(part);
    }
    return result;
  }

  // Mock Gallery data to ensure page isn't empty out-of-the-box
  const defaultGallery = [
    { id: 1, category: "psychology", filename: "IMG_0001.jpg", desc: "การประเมินจิตวิทยาและบุคลิกภาพ (18 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=800" },
    { id: 2, category: "psychology", filename: "IMG_0002.jpg", desc: "การประเมินจิตวิทยาและบุคลิกภาพ (18 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=800" },
    { id: 3, category: "orientation", filename: "IMG_0003.jpg", desc: "การชี้แจงหลักสูตรและการเตรียมตัว (18 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&q=80&w=800" },
    { id: 4, category: "opening", filename: "IMG_0006.jpg", desc: "พิธีเปิดการอบรมและบรรยายพิเศษ (18 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&q=80&w=800" },
    { id: 5, category: "psychology", filename: "IMG_0008.jpg", desc: "การประเมินจิตวิทยาและบุคลิกภาพ (19 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?auto=format&fit=crop&q=80&w=800" },
    { id: 6, category: "policy", filename: "IMG_0010.jpg", desc: "ผู้บริหารกับการพัฒนานโยบายฯ (20 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800" },
    { id: 7, category: "psychology", filename: "IMG_0013.jpg", desc: "การประเมินจิตวิทยาและบุคลิกภาพ (18 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=800" },
    { id: 8, category: "orientation", filename: "IMG_0014.jpg", desc: "การประเมินจิตวิทยาและบุคลิกภาพ (18 พ.ค. 69)", image_url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=800" }
  ];

  let galleryData = defaultGallery;

  // บันทึกการเปลี่ยนแปลงอย่างถาวร (localStorage)
  function saveState() {
    // บังคับให้ gasUrl ไม่ว่างเสมอก่อนบันทึก
    if (!state.settings.gasUrl) state.settings.gasUrl = HARDCODED_GAS_URL;
    localStorage.setItem('moph_students', JSON.stringify(state.students));
    localStorage.setItem('moph_schedule', JSON.stringify(state.schedule));
    localStorage.setItem('moph_lecturers', JSON.stringify(state.lecturers));
    localStorage.setItem('moph_gallery_folders', JSON.stringify(state.galleryFolders));
    localStorage.setItem('moph_hero_slides', JSON.stringify(state.heroSlides));
    localStorage.setItem('moph_settings', JSON.stringify(state.settings));
  }

  // ==========================================
  // 2. Animated Loading Screen Sequence
  // ==========================================
  function runLoader() {
    const loadingScreen = document.getElementById('loading-screen');
    const progressBar = document.getElementById('loader-progress-bar');
    const quoteText = document.getElementById('loader-quote');
    const authorText = document.getElementById('loader-author');
    
    // Choose random leadership quote
    const quotes = window.MOPH_LEADERSHIP_QUOTES || [];
    if (quotes.length > 0) {
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      quoteText.textContent = `"${randomQuote.quote}"`;
      authorText.textContent = `— ${randomQuote.author}`;
    }

    let progress = 0;
    const interval = setInterval(() => {
      // Accelerate progress slightly at start, slow down towards end
      const increment = progress < 40 ? 4 : (progress < 85 ? 2.5 : 1);
      progress += increment;
      
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        
        // Hide loader after a tiny delay so reader can finish
        setTimeout(() => {
          loadingScreen.classList.add('fade-out');
        }, 300);
      }
      progressBar.style.width = `${progress}%`;
    }, 40);
  }

  runLoader();

  // ==========================================
  // 3. Dynamic Sidebar Routing & Nav
  // ==========================================
  const sidebarNav = document.getElementById('sidebar-nav');
  const menuLinks = document.querySelectorAll('.menu-item-link');
  const pageSections = document.querySelectorAll('.page-section');
  const pageTitleBanner = document.getElementById('page-title-banner');
  const menuToggleBtn = document.getElementById('menu-toggle-btn');

  function navigateTo(pageId) {
    // เตือนเมื่อแอดมินแก้ไขข้อมูลในหน้าจัดการข้อมูลแล้วยังไม่ได้บันทึก ก่อนจะกดเปลี่ยนเมนู
    if (state.activePage === 'admin-page' && pageId !== 'admin-page' && hasUnsavedChanges) {
      const confirmLeave = confirm("⚠️ คุณมีข้อมูลการเปลี่ยนแปลงที่ยังไม่ได้บันทึกไปยัง Google Sheets (ข้อมูลล่าสุดอาจสูญหายได้)\n\nต้องการสลับหน้าโดยไม่บันทึกใช่หรือไม่?");
      if (!confirmLeave) {
        return; // ยกเลิกการเปลี่ยนหน้า
      }
    }

    // Hide all pages
    pageSections.forEach(section => section.classList.remove('active'));
    
    // Show target page
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
      targetPage.classList.add('active');
    }
    
    // Update active class on links
    menuLinks.forEach(link => {
      if (link.getAttribute('data-target') === pageId) {
        link.classList.add('active');
        // Update Title Banner
        pageTitleBanner.textContent = link.textContent.trim();
      } else {
        link.classList.remove('active');
      }
    });

    // Update state
    state.activePage = pageId;
    
    // Scroll content to top
    document.querySelector('.main-content').scrollTop = 0;
  }

  // แจ้งเตือนเมื่อปิดบราวเซอร์/ปิดแท็บขณะที่ยังไม่ได้บันทึก
  window.addEventListener('beforeunload', (e) => {
    if (hasUnsavedChanges) {
      const message = "⚠️ คุณมีข้อมูลการเปลี่ยนแปลงที่ยังไม่ได้บันทึกไปยัง Google Sheets ข้อมูลล่าสุดอาจสูญหายได้";
      e.preventDefault();
      e.returnValue = message;
      return message;
    }
  });

  // Bind Sidebar clicks
  menuLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetPage = link.getAttribute('data-target');
      navigateTo(targetPage);
      
      // Close mobile menu if open
      if (window.innerWidth <= 768) {
        sidebarNav.classList.remove('active');
      }
    });
  });

  // Bind inline navigation clicks
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('.navigate-to');
    if (navBtn) {
      const pageId = navBtn.getAttribute('data-target');
      navigateTo(pageId);
    }
  });

  // Mobile Menu Toggle
  menuToggleBtn.addEventListener('click', () => {
    sidebarNav.classList.toggle('active');
  });

  // Close sidebar drawer if clicked outside on mobile
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && 
        !sidebarNav.contains(e.target) && 
        !menuToggleBtn.contains(e.target) && 
        sidebarNav.classList.contains('active')) {
      sidebarNav.classList.remove('active');
    }
  });


  // ==========================================
  // 4. Modals Controller
  // ==========================================
  const modals = document.querySelectorAll('.modal-overlay');
  
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
    }
  }

  function closeModal(modal) {
    if (modal) {
      modal.classList.remove('active');
    }
  }

  // Bind Close Buttons in Modals
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(btn.closest('.modal-overlay'));
    });
  });

  // Click outside modal content to close
  modals.forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(modal);
      }
    });
  });


  // ==========================================
  // 5. Schedule Engine & Filter (ตารางเรียน)
  // ==========================================
  const scheduleContainer = document.getElementById('schedule-timeline-container');
  const weekTabsNav = document.getElementById('week-tabs-nav');
  const weekTitleDisplay = document.getElementById('week-title-display');
  const weekDatesDisplay = document.getElementById('week-dates-display');
  const weekModeDisplay = document.getElementById('week-mode-display');
  
  // Schedule Filter Inputs
  const filterSearch = document.getElementById('filter-search');
  const filterWeek = document.getElementById('filter-week');
  const filterDate = document.getElementById('filter-date');
  const filterLecturer = document.getElementById('filter-lecturer');
  const filterLocation = document.getElementById('filter-location');
  const btnResetFilters = document.getElementById('btn-reset-filters');
  const btnDownloadPDF = document.getElementById('btn-download-pdf-schedule');

  // Trigger PDF file download
  btnDownloadPDF.addEventListener('click', () => {
    // Open/download the PDF uploaded in root directory
    window.open('ตารางอบรม นบสสธ 7.pdf', '_blank');
  });

  // Build filter options dynamically
  function initFilterOptions() {
    // Reset lists
    filterLecturer.innerHTML = '<option value="">-- ทุกท่าน --</option>';
    filterLocation.innerHTML = '<option value="">-- ทุกสถานที่ --</option>';

    // Collect unique lecturers & locations
    const lecturersSet = new Set();
    const locationsSet = new Set();

    state.schedule.forEach(wk => {
      wk.sessions.forEach(sess => {
        if (sess.lecturers) {
          sess.lecturers.forEach(l => {
            if (l && l !== "-" && l.trim()) lecturersSet.add(l.trim());
          });
        }
        if (sess.location && sess.location !== "-" && sess.location.trim()) {
          locationsSet.add(sess.location.trim());
        }
      });
    });

    // Populate Lecturer dropdown
    Array.from(lecturersSet).sort().forEach(lecturer => {
      const opt = document.createElement('option');
      opt.value = lecturer;
      opt.textContent = lecturer;
      filterLecturer.appendChild(opt);
    });

    // Populate Location dropdown
    Array.from(locationsSet).sort().forEach(loc => {
      const opt = document.createElement('option');
      opt.value = loc;
      opt.textContent = loc;
      filterLocation.appendChild(opt);
    });

    // Populate Admin Lecturer dropdown
    const adminFilterLecturer = document.getElementById('admin-filter-lecturer');
    if (adminFilterLecturer) {
      adminFilterLecturer.innerHTML = '<option value="">-- ทุกวิทยากร --</option>';
      Array.from(lecturersSet).sort().forEach(lecturer => {
        const opt = document.createElement('option');
        opt.value = lecturer;
        opt.textContent = lecturer;
        adminFilterLecturer.appendChild(opt);
      });
    }

    // Populate Admin Location dropdown
    const adminFilterLocation = document.getElementById('admin-filter-location');
    if (adminFilterLocation) {
      adminFilterLocation.innerHTML = '<option value="">-- ทุกสถานที่ --</option>';
      Array.from(locationsSet).sort().forEach(loc => {
        const opt = document.createElement('option');
        opt.value = loc;
        opt.textContent = loc;
        adminFilterLocation.appendChild(opt);
      });
    }
  }

  // Render Schedule Grid
  function renderSchedule() {
    scheduleContainer.innerHTML = '';
    
    const searchVal = filterSearch.value.toLowerCase().trim();
    const weekVal = filterWeek.value;
    const dateVal = filterDate.value; // yyyy-mm-dd
    const lecturerVal = filterLecturer.value;
    const locationVal = filterLocation.value;

    const isFiltering = searchVal || weekVal || dateVal || lecturerVal || locationVal;
    
    // Hide or show week pills based on whether we are filtering globally across weeks
    if (isFiltering && !weekVal) {
      weekTabsNav.style.display = 'none';
      document.getElementById('week-info-banner').style.display = 'none';
    } else {
      weekTabsNav.style.display = 'flex';
      document.getElementById('week-info-banner').style.display = 'flex';
      
      // Render dynamic week pills
      renderWeekTabs();
    }

    // Filter weeks
    let filteredWeeks = state.schedule;
    if (!isFiltering || weekVal) {
      const targetWk = weekVal ? parseInt(weekVal) : state.activeWeek;
      filteredWeeks = state.schedule.filter(w => w.week === targetWk);
      
      // Update Banner Info
      if (filteredWeeks.length > 0) {
        const activeW = filteredWeeks[0];
        weekTitleDisplay.textContent = `สัปดาห์ที่ ${activeW.week}`;
        weekDatesDisplay.textContent = `ระยะเวลา: ${activeW.dates}`;
        weekModeDisplay.innerHTML = `<i class="fa-solid fa-location-dot"></i> รูปแบบ: ${activeW.mode} ณ ${activeW.location}`;
      }
    }

    // Loop weeks
    filteredWeeks.forEach(wk => {
      // Group sessions by day
      const sessionsByDay = {};
      
      wk.sessions.forEach(sess => {
        // Apply search & dropdown filters
        if (searchVal) {
          const matchSubj = sess.subject && sess.subject.toLowerCase().includes(searchVal);
          const matchDetails = sess.details && sess.details.toLowerCase().includes(searchVal);
          const matchLect = sess.lecturers && sess.lecturers.some(l => l.toLowerCase().includes(searchVal));
          if (!matchSubj && !matchDetails && !matchLect) return;
        }

        if (lecturerVal) {
          if (!sess.lecturers || !sess.lecturers.includes(lecturerVal)) return;
        }

        if (locationVal) {
          if (sess.location !== locationVal) return;
        }

        if (dateVal) {
          // Parse dateVal (e.g. 2026-05-18) to match the day text e.g. "18 พฤษภาคม" or "18 พ.ค."
          // Simple match: check if the day number is in the session day text
          const dayNum = parseInt(dateVal.split('-')[2]);
          const monthNum = parseInt(dateVal.split('-')[1]);
          const monthsThai = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
          const monthName = monthsThai[monthNum - 1];
          
          const matchDay = sess.day.includes(dayNum.toString()) && sess.day.includes(monthName);
          if (!matchDay) return;
        }

        if (!sessionsByDay[sess.day]) {
          sessionsByDay[sess.day] = [];
        }
        sessionsByDay[sess.day].push(sess);
      });

      // Render Days
      const daysSorted = Object.keys(sessionsByDay);
      if (daysSorted.length === 0) {
        return; // Skip week if no sessions matched
      }

      daysSorted.forEach(day => {
        const daySessions = sessionsByDay[day];
        
        const dayCard = document.createElement('div');
        dayCard.className = 'timeline-day-card';
        
        let sessionsHtml = '';
        daySessions.forEach(sess => {
          const lecturersStr = sess.lecturers ? sess.lecturers.join(', ') : '-';
          const hasMaterial = sess.slide_url && sess.slide_url !== "-";
          const hasSummary = sess.summary_url && sess.summary_url !== "-";
          const hasOnepage = sess.onepage_url && sess.onepage_url !== "-";
          
          sessionsHtml += `
            <div class="session-row">
              <div class="session-time-box">
                <i class="fa-regular fa-clock"></i>
                <span>${sess.time}</span>
              </div>
              <div class="session-info">
                <div class="session-subject">${sess.subject}</div>
                <div class="session-lecturers">
                  <i class="fa-solid fa-user-tie"></i>
                  <span>วิทยากร: ${lecturersStr}</span>
                </div>
                <div class="session-meta-row">
                  ${isSessionCurrentlyActive(sess) ? `<span class="live-badge-glow" style="margin-right: 0.5rem; font-size: 0.7rem; padding: 0.15rem 0.5rem;"><i class="fa-solid fa-circle"></i> กำลังเรียน (Live)</span>` : ''}
                  <span class="session-meta-tag"><i class="fa-solid fa-location-dot"></i> ${sess.location}</span>
                  ${hasMaterial ? `<span class="session-meta-tag material-tag"><i class="fa-solid fa-chalkboard"></i> สไลด์</span>` : ''}
                  ${hasSummary ? `<span class="session-meta-tag material-tag" style="background-color: rgba(52, 152, 219, 0.1); color: #2980b9; border-color: rgba(52, 152, 219, 0.2);"><i class="fa-solid fa-file-text"></i> สรุป</span>` : ''}
                  ${hasOnepage ? `<span class="session-meta-tag material-tag" style="background-color: rgba(155, 89, 182, 0.1); color: #8e44ad; border-color: rgba(155, 89, 182, 0.2);"><i class="fa-solid fa-file-image"></i> Onepage</span>` : ''}
                </div>
              </div>
              <div class="session-action-box">
                <button class="btn-view-details" data-week="${wk.week}" data-day="${day}" data-time="${sess.time}">
                  ดูเนื้อหา <i class="fa-solid fa-circle-chevron-right"></i>
                </button>
              </div>
            </div>
          `;
        });

        dayCard.innerHTML = `
          <div class="day-card-header">
            <div class="day-card-title">${day}</div>
            <div class="day-card-badge">สัปดาห์ที่ ${wk.week}</div>
          </div>
          <div class="day-card-sessions">
            ${sessionsHtml}
          </div>
        `;
        scheduleContainer.appendChild(dayCard);
      });
    });

    if (scheduleContainer.innerHTML === '') {
      scheduleContainer.innerHTML = `
        <div style="text-align: center; padding: 4rem 2rem; background: #fff; border-radius: var(--radius-md); border: 1px solid var(--border-light); color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 3rem; margin-bottom: 1rem; color: var(--primary-light);"></i>
          <p>ไม่พบรายการตารางอบรมที่ตรงกับเงื่อนไขการค้นหาของคุณ</p>
        </div>
      `;
    }
  }

  // Week Pills click handler
  weekTabsNav.addEventListener('click', (e) => {
    const pill = e.target.closest('.week-tab-pill');
    if (pill) {
      document.querySelectorAll('.week-tab-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.activeWeek = parseInt(pill.getAttribute('data-week'));
      renderSchedule();
    }
  });

  // Filter triggers
  [filterSearch, filterWeek, filterDate, filterLecturer, filterLocation].forEach(input => {
    input.addEventListener('change', renderSchedule);
    input.addEventListener('keyup', renderSchedule);
  });

  // Admin Schedule Filter triggers
  const adminFilterSearch = document.getElementById('admin-filter-search');
  const adminFilterWeek = document.getElementById('admin-filter-week');
  const adminFilterLecturer = document.getElementById('admin-filter-lecturer');
  const adminFilterLocation = document.getElementById('admin-filter-location');
  
  if (adminFilterSearch && adminFilterWeek && adminFilterLecturer && adminFilterLocation) {
    [adminFilterSearch, adminFilterWeek, adminFilterLecturer, adminFilterLocation].forEach(input => {
      input.addEventListener('change', renderAdminSchedule);
      input.addEventListener('keyup', renderAdminSchedule);
    });
  }

  // Reset Filters button
  btnResetFilters.addEventListener('click', () => {
    filterSearch.value = '';
    filterWeek.value = '';
    filterDate.value = '';
    filterLecturer.value = '';
    filterLocation.value = '';
    state.activeWeek = 1;
    renderSchedule();
  });


  // ==========================================
  // 6. Student Directory (ทำเนียบรุ่น)
  // ==========================================
  const studentsContainer = document.getElementById('students-grid-container');
  const yearbookSearch = document.getElementById('yearbook-search');
  const studentCountBadge = document.getElementById('student-count-badge');

  function renderStudents() {
    studentsContainer.innerHTML = '';
    const q = yearbookSearch.value.toLowerCase().trim();
    
    let count = 0;
    state.students.forEach(student => {
      // Filter search
      if (q) {
        const matchName = student.name.toLowerCase().includes(q);
        const matchPos = student.position.toLowerCase().includes(q);
        const matchOrg = student.organization.toLowerCase().includes(q);
        if (!matchName && !matchPos && !matchOrg) return;
      }

      count++;
      
      const card = document.createElement('div');
      card.className = 'student-card';
      card.setAttribute('data-id', student.id);
      
      // Default placeholder avatar if blank
      const avatarUrl = student.image || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200';
      
      card.innerHTML = `
        <div class="student-card-id">${student.id}</div>
        <div class="student-avatar-container">
          <div class="student-avatar-border"></div>
          <img src="${avatarUrl}" alt="${student.name}" class="student-avatar" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'">
        </div>
        <div class="student-name">${student.name}</div>
        <div class="student-position">${student.position}</div>
        <div class="student-organization">${student.organization}</div>
      `;
      
      studentsContainer.appendChild(card);
    });

    studentCountBadge.innerHTML = `<i class="fa-solid fa-users"></i> ค้นพบ ${count} ท่าน`;

    if (count === 0) {
      studentsContainer.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem 2rem; background: #fff; border-radius: var(--radius-md); border: 1px solid var(--border-light); color: var(--text-muted);">
          <i class="fa-solid fa-user-slash" style="font-size: 3rem; margin-bottom: 1rem; color: var(--primary-light);"></i>
          <p>ไม่พบรายชื่อผู้เข้าร่วมอบรมตามคำค้นหา</p>
        </div>
      `;
    }
  }

  yearbookSearch.addEventListener('keyup', renderStudents);


  // ==========================================
  // 7. Lecturers Directory (ทำเนียบวิทยากร)
  // ==========================================
  const lecturersContainer = document.getElementById('lecturers-grid-container');
  const lecturersSearch = document.getElementById('lecturers-search');
  const lecturerCountBadge = document.getElementById('lecturer-count-badge');

  // Compute lecturers list dynamically based on the current schedule to cross-reference accurately
  function updateLecturersState() {
    const lecturersMap = {};
    let idCounter = 1;

    state.schedule.forEach(wk => {
      wk.sessions.forEach(sess => {
        if (sess.lecturers) {
          const sessImages = sess.lecturer_images ? splitLecturerImages(sess.lecturer_images) : [];
          sess.lecturers.forEach((l, idx) => {
            if (l === "-" || !l.trim()) return;
            const key = l.trim();
            const imageFromSession = sessImages[idx] || "";
            if (!lecturersMap[key]) {
              // Try to find in existing lecturers state
              const existing = state.lecturers.find(lx => lx.name === key);
              lecturersMap[key] = {
                id: existing ? existing.id : idCounter++,
                name: key,
                position: existing ? existing.position : "วิทยากรผู้ทรงคุณวุฒิ",
                organization: existing ? existing.organization : "หน่วยงานภาคสาธารณสุข",
                image: imageFromSession || (existing && existing.image ? existing.image : ""),
                teaching_weeks: [wk.week],
                subjects: [sess.subject]
              };
            } else {
              const item = lecturersMap[key];
              if (!item.teaching_weeks.includes(wk.week)) item.teaching_weeks.push(wk.week);
              if (!item.subjects.includes(sess.subject)) item.subjects.push(sess.subject);
              if (imageFromSession && !item.image) {
                item.image = imageFromSession;
              }
            }
          });
        }
      });
    });

    state.lecturers = Object.values(lecturersMap).sort((a,b) => a.name.localeCompare(b.name, 'th'));
  }

  function renderLecturers() {
    lecturersContainer.innerHTML = '';
    const q = lecturersSearch.value.toLowerCase().trim();
    
    let count = 0;
    state.lecturers.forEach(lecturer => {
      if (q) {
        const matchName = lecturer.name.toLowerCase().includes(q);
        const matchPos = lecturer.position.toLowerCase().includes(q);
        const matchOrg = lecturer.organization.toLowerCase().includes(q);
        if (!matchName && !matchPos && !matchOrg) return;
      }

      count++;

      // Create lecturer card
      const card = document.createElement('div');
      card.className = 'lecturer-card';
      card.setAttribute('data-name', lecturer.name);

      const avatarUrl = lecturer.image || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200';
      const weeksBadges = lecturer.teaching_weeks.map(w => `<span class="lecturer-week-badge">สัปดาห์ที่ ${w}</span>`).join(' ');

      card.innerHTML = `
        <div class="lecturer-avatar-container">
          <div class="lecturer-avatar-border-ring"></div>
          <img src="${avatarUrl}" alt="${lecturer.name}" class="lecturer-avatar" onerror="this.src='https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200'">
        </div>
        <div class="lecturer-name">${lecturer.name}</div>
        <div class="lecturer-pos">${lecturer.position}</div>
        <div class="lecturer-org">${lecturer.organization}</div>
        <div class="lecturer-badge-row">
          ${weeksBadges}
        </div>
      `;

      lecturersContainer.appendChild(card);
    });

    lecturerCountBadge.innerHTML = `<i class="fa-solid fa-chalkboard-user"></i> ทั้งหมด ${count} ท่าน`;

    if (count === 0) {
      lecturersContainer.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem 2rem; background: #fff; border-radius: var(--radius-md); border: 1px solid var(--border-light); color: var(--text-muted);">
          <i class="fa-solid fa-user-slash" style="font-size: 3rem; margin-bottom: 1rem; color: var(--primary-light);"></i>
          <p>ไม่พบรายชื่ออาจารย์วิทยากรตามคำค้นหา</p>
        </div>
      `;
    }
  }

  lecturersSearch.addEventListener('keyup', renderLecturers);


  // ==========================================
  // 8. Hero Slideshow Controller (หน้าแรก)
  // ==========================================
  let currentSlideIndex = 0;
  let slideshowInterval = null;

  function renderHeroSlideshow() {
    const slideshowContainer = document.getElementById('hero-slideshow');
    const dotsContainer = document.getElementById('hero-slide-dots');
    if (!slideshowContainer || !dotsContainer) return;

    // ล้างข้อมูลเดิม (ยกเว้นปุ่ม Prev/Next)
    const prevBtn = document.getElementById('hero-slide-prev');
    const nextBtn = document.getElementById('hero-slide-next');
    slideshowContainer.innerHTML = '';
    dotsContainer.innerHTML = '';

    if (prevBtn) slideshowContainer.appendChild(prevBtn);
    if (nextBtn) slideshowContainer.appendChild(nextBtn);
    slideshowContainer.appendChild(dotsContainer);

    if (state.heroSlides.length === 0) {
      const fallbackDiv = document.createElement('div');
      fallbackDiv.className = 'hero-slide active';
      fallbackDiv.innerHTML = `
        <img src="logo_web.png" style="object-fit: contain; padding: 2rem;">
        <div class="hero-slide-caption-overlay">
          <h4>หลักสูตร นบส.สธ. รุ่นที่ 7</h4>
          <p>กระทรวงสาธารณสุข</p>
        </div>
      `;
      slideshowContainer.appendChild(fallbackDiv);
      return;
    }

    state.heroSlides.forEach((slide, idx) => {
      const slideDiv = document.createElement('div');
      slideDiv.className = `hero-slide ${idx === currentSlideIndex ? 'active' : ''}`;
      
      const img = document.createElement('img');
      img.src = getGoogleDriveImageUrl(slide.url);
      img.alt = slide.caption || "";
      img.onerror = () => {
        img.src = 'logo_web.png';
        img.style.objectFit = 'contain';
      };

      slideDiv.appendChild(img);

      if (slide.caption || slide.subtitle) {
        const captionDiv = document.createElement('div');
        captionDiv.className = 'hero-slide-caption-overlay';
        captionDiv.innerHTML = `
          ${slide.caption ? `<h4>${slide.caption}</h4>` : ''}
          ${slide.subtitle ? `<p>${slide.subtitle}</p>` : ''}
        `;
        slideDiv.appendChild(captionDiv);
      }

      slideshowContainer.appendChild(slideDiv);

      const dot = document.createElement('span');
      dot.className = `hero-slide-dot ${idx === currentSlideIndex ? 'active' : ''}`;
      dot.setAttribute('data-index', idx);
      dotsContainer.appendChild(dot);
    });

    startSlideshowTimer();
  }

  function startSlideshowTimer() {
    if (slideshowInterval) clearInterval(slideshowInterval);
    slideshowInterval = setInterval(() => {
      goToSlide(currentSlideIndex + 1);
    }, 5000);
  }

  function goToSlide(index) {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-slide-dot');
    if (slides.length === 0) return;

    currentSlideIndex = (index + slides.length) % slides.length;

    slides.forEach((slide, idx) => {
      if (idx === currentSlideIndex) {
        slide.classList.add('active');
      } else {
        slide.classList.remove('active');
      }
    });

    dots.forEach((dot, idx) => {
      if (idx === currentSlideIndex) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }

  // Bind Buttons
  document.addEventListener('click', (e) => {
    if (e.target.closest('#hero-slide-prev')) {
      goToSlide(currentSlideIndex - 1);
      startSlideshowTimer();
    }
    if (e.target.closest('#hero-slide-next')) {
      goToSlide(currentSlideIndex + 1);
      startSlideshowTimer();
    }
    const dot = e.target.closest('.hero-slide-dot');
    if (dot) {
      const idx = parseInt(dot.getAttribute('data-index'));
      goToSlide(idx);
      startSlideshowTimer();
    }
  });


  // ==========================================
  // 9. Gallery Folders Controller (ภาพกิจกรรม)
  // ==========================================
  const galleryFoldersGrid = document.getElementById('gallery-folders-grid');
  const galleryFoldersView = document.getElementById('gallery-folders-view');
  const galleryFolderDetail = document.getElementById('gallery-folder-detail');
  const galleryFolderDetailTitle = document.getElementById('gallery-folder-detail-title');
  const galleryFolderIframe = document.getElementById('gallery-folder-iframe');
  const galleryFolderCountBadge = document.getElementById('gallery-folder-count-badge');
  const galleryBackBtn = document.getElementById('gallery-back-btn');
  const btnOpenDriveFullscreen = document.getElementById('btn-open-drive-fullscreen');

  let activeFolderId = null;

  // Helper to extract Google Drive Folder ID from a full sharing URL
  function extractGoogleDriveFolderId(urlOrId) {
    if (!urlOrId) return "";
    urlOrId = urlOrId.trim();
    let match = urlOrId.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) return match[1];
    match = urlOrId.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) return match[1];
    return urlOrId;
  }

  function renderGalleryFolders() {
    if (!galleryFoldersGrid) return;
    galleryFoldersGrid.innerHTML = '';

    if (galleryFolderCountBadge) {
      galleryFolderCountBadge.innerHTML = `<i class="fa-solid fa-folder-open"></i> ทั้งหมด ${state.galleryFolders.length} โฟลเดอร์`;
    }

    if (state.galleryFolders.length === 0) {
      galleryFoldersGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem 2rem; background: #fff; border-radius: var(--radius-md); border: 1px solid var(--border-light); color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 3rem; margin-bottom: 1rem; color: var(--primary-light);"></i>
          <p>ไม่มีโฟลเดอร์ภาพกิจกรรมในระบบ</p>
        </div>
      `;
      return;
    }

    state.galleryFolders.forEach(folder => {
      const card = document.createElement('div');
      card.className = 'gallery-folder-card';
      card.setAttribute('data-id', folder.id);
      
      const icon = folder.icon || 'fa-solid fa-folder-open';
      const colorBg = folder.color || 'rgba(15,76,58,0.1)';
      
      card.innerHTML = `
        <div class="gallery-folder-icon-box" style="background-color: ${colorBg};">
          <i class="${icon}"></i>
        </div>
        <div class="gallery-folder-info">
          <h4 class="gallery-folder-title">${folder.name}</h4>
          <p class="gallery-folder-desc">${folder.desc || 'คลิกเพื่อเข้าชมภาพกิจกรรม'}</p>
        </div>
        <div class="gallery-folder-arrow">
          <i class="fa-solid fa-circle-chevron-right"></i>
        </div>
      `;
      galleryFoldersGrid.appendChild(card);
    });
  }

  function openGalleryFolder(folderId) {
    const folder = state.galleryFolders.find(f => f.id === folderId);
    if (!folder) return;

    activeFolderId = folderId;
    const cleanId = extractGoogleDriveFolderId(folder.driveId);
    
    const targetSrc = `https://drive.google.com/embeddedfolderview?id=${cleanId}#grid`;
    
    const loadingEl = document.getElementById('gallery-drive-loading');
    if (loadingEl) {
      loadingEl.style.display = 'flex';
      loadingEl.style.opacity = '1';
    }
    
    galleryFolderIframe.src = targetSrc;
    
    if (galleryFolderDetailTitle) {
      galleryFolderDetailTitle.innerHTML = `
        <i class="${folder.icon || 'fa-solid fa-folder-open'}" style="color: var(--accent);"></i>
        <span>${folder.name}</span>
      `;
    }

    galleryFoldersView.style.display = 'none';
    galleryFolderDetail.style.display = 'block';

    if (btnOpenDriveFullscreen) {
      btnOpenDriveFullscreen.onclick = () => {
        window.open(`https://drive.google.com/drive/folders/${cleanId}`, '_blank');
      };
    }
  }

  if (galleryBackBtn) {
    galleryBackBtn.addEventListener('click', () => {
      galleryFolderIframe.src = '';
      galleryFolderDetail.style.display = 'none';
      galleryFoldersView.style.display = 'block';
      activeFolderId = null;
    });
  }

  if (galleryFoldersGrid) {
    galleryFoldersGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.gallery-folder-card');
      if (card) {
        const id = parseInt(card.getAttribute('data-id'));
        openGalleryFolder(id);
      }
    });
  }

  // legacy definitions for backward compatibility
  function renderGallery() {
    renderGalleryFolders();
  }
  function initGalleryTabs() {}


  // ==========================================
  // 9. Materials Repositories (คลังสื่อการสอน)
  // ==========================================
  const materialsContainer = document.getElementById('materials-grid-container');
  const materialsSearch = document.getElementById('materials-search');

  function renderMaterials() {
    materialsContainer.innerHTML = '';
    const q = materialsSearch.value.toLowerCase().trim();

    let count = 0;
    state.schedule.forEach(wk => {
      wk.sessions.forEach(sess => {
        // Show sessions that have slides, summaries, or onepages
        const hasMaterial = (sess.slide_url && sess.slide_url !== "-") || 
                            (sess.summary_url && sess.summary_url !== "-") || 
                            (sess.onepage_url && sess.onepage_url !== "-");
        if (!hasMaterial) return;

        if (q) {
          const matchTitle = sess.subject.toLowerCase().includes(q);
          const matchLect = sess.lecturers && sess.lecturers.some(l => l.toLowerCase().includes(q));
          if (!matchTitle && !matchLect) return;
        }

        count++;
        const lecturersStr = sess.lecturers ? sess.lecturers.join(', ') : '-';
        
        // Build download buttons HTML
        let buttonsHtml = '';
        if (sess.slide_url && sess.slide_url !== "-") {
          buttonsHtml += `
            <a href="${sess.slide_url}" target="_blank" class="btn-download-material slide-btn">
              <i class="fa-solid fa-chalkboard"></i> ดาวน์โหลดสไลด์
            </a>
          `;
        }
        if (sess.summary_url && sess.summary_url !== "-") {
          buttonsHtml += `
            <a href="${sess.summary_url}" target="_blank" class="btn-download-material summary-btn">
              <i class="fa-solid fa-file-invoice"></i> ดาวน์โหลดสรุปย่อ
            </a>
          `;
        }
        if (sess.onepage_url && sess.onepage_url !== "-") {
          buttonsHtml += `
            <a href="${sess.onepage_url}" target="_blank" class="btn-download-material onepage-btn">
              <i class="fa-solid fa-file-image"></i> ดาวน์โหลด One Page
            </a>
          `;
        }

        const mode = wk.mode || (wk.week === 1 || wk.week === 10 ? "Onsite" : (wk.week === 5 ? "Onsite" : "Online"));
        const isOnline = mode.toLowerCase().includes('online');
        const modeClass = isOnline ? 'online' : 'onsite';

        const card = document.createElement('div');
        card.className = 'material-card';
        card.innerHTML = `
          <div class="material-card-header">
            <div class="material-icon-box">
              <i class="fa-solid fa-graduation-cap"></i>
            </div>
            <span class="material-week-badge"><i class="fa-solid fa-calendar"></i> สัปดาห์ที่ ${wk.week}</span>
          </div>
          <div class="material-info" style="width: 100%;">
            <div class="material-title">${sess.subject}</div>
            <div class="material-lecturer"><i class="fa-solid fa-user-tie"></i> วิทยากร: ${lecturersStr}</div>
            <div class="material-meta" style="margin-top: 0.5rem; margin-bottom: 0.5rem; justify-content: flex-start; gap: 0.5rem;">
              <span class="tab-mode-badge ${modeClass}" style="margin-left: 0; font-size: 0.65rem;">${mode}</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 0.1rem; margin-top: 0.5rem;">
              ${buttonsHtml}
            </div>
          </div>
        `;
        materialsContainer.appendChild(card);
      });
    });

    if (count === 0) {
      materialsContainer.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem 2rem; background: #fff; border-radius: var(--radius-md); border: 1px solid var(--border-light); color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 3rem; margin-bottom: 1rem; color: var(--primary-light);"></i>
          <p>ไม่พบไฟล์สื่อการสอนที่ตรงเงื่อนไข</p>
        </div>
      `;
    }
  }

  materialsSearch.addEventListener('keyup', renderMaterials);


  // ==========================================
  // 10. Detail Modals Loader & Click Events
  // ==========================================
  
  // Click on Student Card -> Detail Modal
  studentsContainer.addEventListener('click', (e) => {
    const card = e.target.closest('.student-card');
    if (card) {
      const id = parseInt(card.getAttribute('data-id'));
      const student = state.students.find(s => s.id === id);
      if (student) {
        const avatarUrl = student.image || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200';
        
        document.getElementById('modal-student-avatar').src = avatarUrl;
        document.getElementById('modal-student-name').textContent = student.name;
        document.getElementById('modal-student-pos').textContent = student.position;
        document.getElementById('modal-student-org').textContent = student.organization;
        document.getElementById('modal-student-tel').textContent = student.tel || '—';
        document.getElementById('modal-student-email').textContent = student.email || '—';
        document.getElementById('modal-student-bio').textContent = student.bio || `นักบริหารระดับสูง รุ่นที่ 7 สังกัด ${student.organization}`;
        
        openModal('modal-student-detail');
      }
    }
  });

  // Click on Lecturer Card -> Modal Details
  lecturersContainer.addEventListener('click', (e) => {
    const card = e.target.closest('.lecturer-card');
    if (card) {
      const name = card.getAttribute('data-name');
      const lecturer = state.lecturers.find(l => l.name === name);
      if (lecturer) {
        // We reuse the Course Detail Modal or show a summary
        const modal = document.getElementById('modal-course-detail');
        
        document.getElementById('modal-course-tags').innerHTML = `
          <span class="day-card-badge">วิทยากรผู้ทรงคุณวุฒิ</span>
        `;
        document.getElementById('modal-course-title').textContent = lecturer.name;
        
        // List subjects taught
        const subjectsHtml = lecturer.subjects.map(s => `<li>${s}</li>`).join('');
        document.getElementById('modal-course-desc').innerHTML = `
          <strong>ตำแหน่ง:</strong> ${lecturer.position}<br>
          <strong>สังกัด/หน่วยงาน:</strong> ${lecturer.organization}<br><br>
          <strong>วิชาบรรยายหลักในโครงการ:</strong><br>
          <ul style="padding-left: 1.5rem; margin-top: 0.5rem; line-height: 1.6;">
            ${subjectsHtml}
          </ul>
        `;
        
        // Render lecturer profile photo inside list
        const lecturersListContainer = document.getElementById('modal-course-lecturers-list');
        const avatarUrl = lecturer.image || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200';
        lecturersListContainer.innerHTML = `
          <div class="modal-lecturer-item" style="display: flex; align-items: center; gap: 1rem; padding: 0.75rem; background: #f8fafc; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
            <img src="${avatarUrl}" alt="${lecturer.name}" style="width: 50px; height: 50px; border-radius: var(--radius-full); object-fit: cover; border: 2px solid var(--primary-light);" onerror="this.src='https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200'">
            <div>
              <div style="font-weight: 700; color: var(--text-main); font-size: 0.9rem;">${lecturer.name}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">${lecturer.position} | ${lecturer.organization}</div>
            </div>
          </div>
        `;

        document.getElementById('modal-course-time').textContent = 'เวลาอบรมวิชาการหลัก';
        document.getElementById('modal-course-location').textContent = lecturer.organization;
        
        // Hide PDF Preview panel
        document.getElementById('modal-course-preview-container').style.display = 'none';
        
        openModal('modal-course-detail');
      }
    }
  });

  // Click on View Course details -> Modal Details
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-view-details');
    if (btn) {
      const wkNum = parseInt(btn.getAttribute('data-week'));
      const day = btn.getAttribute('data-day');
      const time = btn.getAttribute('data-time');
      
      const weekData = state.schedule.find(w => w.week === wkNum);
      if (weekData) {
        const session = weekData.sessions.find(s => s.day === day && s.time === time);
        if (session) {
          document.getElementById('modal-course-tags').innerHTML = `
            <span class="day-card-badge">สัปดาห์ที่ ${wkNum}</span>
            <span class="day-card-badge" style="background-color: var(--accent-light); color: var(--accent);">${weekData.mode}</span>
          `;
          document.getElementById('modal-course-title').textContent = session.subject;
          document.getElementById('modal-course-desc').textContent = session.details || 'การอบรมและบรรยายเนื้อหาวิชาการตามกำหนดการหลักของโครงการ เพื่อการยกระดับสมรรถนะนักบริหารระดับสูง กระทรวงสาธารณสุข';
          document.getElementById('modal-course-time').textContent = `${day} | เวลา ${session.time}`;
          document.getElementById('modal-course-location').textContent = session.location;
          
          // Render lecturers list with photos dynamically
          const lecturersListContainer = document.getElementById('modal-course-lecturers-list');
          lecturersListContainer.innerHTML = '';
          
          if (session.lecturers && session.lecturers.length > 0) {
            const lecturerImagesList = session.lecturer_images ? splitLecturerImages(session.lecturer_images) : [];
            session.lecturers.forEach((lName, idx) => {
              if (lName === "-" || !lName.trim()) return;
              
              let imgUrl = "";
              const lect = state.lecturers.find(lx => lx.name.trim() === lName.trim());
              if (lecturerImagesList[idx]) {
                imgUrl = lecturerImagesList[idx];
              } else {
                imgUrl = (lect && lect.image) ? lect.image : 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200';
              }
              
              const position = (lect && lect.position) ? lect.position : 'วิทยากรผู้ทรงคุณวุฒิ';
              const org = (lect && lect.organization) ? lect.organization : 'หน่วยงานภาคสาธารณสุข';
              
              const div = document.createElement('div');
              div.className = 'modal-lecturer-item';
              div.style.display = 'flex';
              div.style.alignItems = 'center';
              div.style.gap = '1.25rem';
              div.style.padding = '1rem 1.25rem';
              div.style.background = 'linear-gradient(to right, #f8fafc, #ffffff)';
              div.style.borderRadius = 'var(--radius-md)';
              div.style.border = '1px solid var(--border-light)';
              div.style.boxShadow = 'var(--shadow-sm)';
              
              div.innerHTML = `
                <img src="${imgUrl}" alt="${lName}" style="width: 72px; height: 72px; border-radius: 50%; object-fit: cover; object-position: top center; border: 3px solid var(--gold); box-shadow: var(--shadow-md); flex-shrink: 0;" onerror="this.src='https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200'">
                <div>
                  <div style="font-weight: 700; color: var(--primary); font-size: 1rem; margin-bottom: 0.25rem;">${lName}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">${position}</div>
                  <div style="font-size: 0.85rem; color: var(--text-main); font-weight: 500; margin-top: 0.15rem;">${org}</div>
                </div>
              `;
              lecturersListContainer.appendChild(div);
            });
          } else {
            lecturersListContainer.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem;">ไม่มีข้อมูลวิทยากร</div>';
          }

          // Render embedded PDF Preview panel and selector tabs
          const previewTabsContainer = document.getElementById('modal-course-preview-tabs');
          const previewIframe = document.getElementById('modal-course-pdf-iframe');
          const previewContainer = document.getElementById('modal-course-preview-container');
          const fullscreenBtn = document.getElementById('btn-fullscreen-preview');
          
          previewTabsContainer.innerHTML = '';
          previewContainer.style.display = 'none';
          
          let activeDocUrl = null;
          
          const docs = [];
          if (session.slide_url && session.slide_url !== "-") {
            docs.push({ type: 'slide', label: 'สไลด์บรรยาย', url: session.slide_url, icon: 'fa-chalkboard' });
          }
          if (session.summary_url && session.summary_url !== "-") {
            docs.push({ type: 'summary', label: 'สรุปย่อบทเรียน', url: session.summary_url, icon: 'fa-file-lines' });
          }
          if (session.onepage_url && session.onepage_url !== "-") {
            docs.push({ type: 'onepage', label: 'One Page', url: session.onepage_url, icon: 'fa-file-image' });
          }
          
          if (docs.length > 0) {
            previewContainer.style.display = 'block';
            
            docs.forEach((doc, idx) => {
              const tab = document.createElement('button');
              tab.className = `btn btn-sm`;
              tab.style.padding = '0.5rem 1rem';
              tab.style.fontSize = '0.8rem';
              tab.style.borderRadius = 'var(--radius-sm)';
              tab.style.border = '1px solid var(--border-light)';
              tab.style.cursor = 'pointer';
              tab.style.transition = 'all 0.2s';
              
              if (idx === 0) {
                tab.style.backgroundColor = 'var(--primary)';
                tab.style.color = 'white';
              } else {
                tab.style.backgroundColor = '#f1f5f9';
                tab.style.color = 'var(--text-main)';
              }
              
              tab.innerHTML = `<i class="fa-solid ${doc.icon}"></i> ${doc.type === 'slide' ? 'สไลด์' : (doc.type === 'summary' ? 'สรุปย่อ' : 'One Page')}`;
              
              tab.addEventListener('click', () => {
                // Reset other tabs
                Array.from(previewTabsContainer.children).forEach(child => {
                  child.style.backgroundColor = '#f1f5f9';
                  child.style.color = 'var(--text-main)';
                });
                // Activate clicked tab
                tab.style.backgroundColor = 'var(--primary)';
                tab.style.color = 'white';
                
                // Set iframe src to embed URL
                const embedUrl = getGoogleDriveEmbedUrl(doc.url);
                previewIframe.src = embedUrl;
                activeDocUrl = doc.url;
              });
              
              previewTabsContainer.appendChild(tab);
            });
            
            // Set initial preview URL
            const initialEmbedUrl = getGoogleDriveEmbedUrl(docs[0].url);
            previewIframe.src = initialEmbedUrl;
            activeDocUrl = docs[0].url;
            
            // Open full document in new tab on fullscreen button click
            fullscreenBtn.onclick = () => {
              if (activeDocUrl) {
                window.open(activeDocUrl, '_blank');
              }
            };
          }
          
          openModal('modal-course-detail');
        }
      }
    }
  });


  // ==========================================
  // 11. Admin Panel & Security Controller
  // ==========================================
  const adminLoginPanel = document.getElementById('admin-login-panel');
  const adminDashboardPanel = document.getElementById('admin-dashboard-panel');
  const adminPassInput = document.getElementById('admin-password-input');
  const btnAdminLogin = document.getElementById('btn-admin-login');
  const btnAdminLogout = document.getElementById('btn-admin-logout');
  const adminLoginError = document.getElementById('admin-login-error');
  const syncStatusText = document.getElementById('sync-status-text');
  
  // Tab Elements
  const adminTabBtns = document.querySelectorAll('.admin-tab-btn');
  const adminTabContents = document.querySelectorAll('.admin-tab-content');
  
  // Table Bodies
  const adminStudentsTable = document.getElementById('admin-students-table-body');
  const adminScheduleTable = document.getElementById('admin-schedule-table-body');
  
  // Settings Form Inputs
  const settingsGasUrl = document.getElementById('settings-gas-url');
  const settingsSheetUrl = document.getElementById('settings-sheet-url');
  const settingsAdminPass = document.getElementById('settings-admin-password');
  const settingsDriveFolder = document.getElementById('settings-drive-folder');
  
  // Submits & Connection testing buttons
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const btnTestConn = document.getElementById('btn-test-connection');
  const btnPushLocalData = document.getElementById('btn-push-local-data');
  const btnSyncNow = document.getElementById('btn-sync-now');

  // Verify Admin Login Status
  function updateAdminPanelUI() {
    if (state.isLoggedIn) {
      adminLoginPanel.style.display = 'none';
      adminDashboardPanel.style.display = 'flex';
      
      // Load current settings values into form
      settingsGasUrl.value = state.settings.gasUrl;
      settingsSheetUrl.value = state.settings.sheetUrl;
      settingsDriveFolder.value = state.settings.driveFolderId;
      settingsAdminPass.value = ''; // keep blank for security
      
      // Update Sync Status Banner
      updateSyncBannerWarning();

      renderAdminStudents();
      renderAdminSchedule();
    } else {
      adminLoginPanel.style.display = 'block';
      adminDashboardPanel.style.display = 'none';
    }
  }

  // Handle Login Click
  btnAdminLogin.addEventListener('click', () => {
    const typedPass = adminPassInput.value;
    if (typedPass === state.settings.adminPassword) {
      state.isLoggedIn = true;
      sessionStorage.setItem('moph_is_logged_in', 'true');
      adminLoginError.style.display = 'none';
      adminPassInput.value = '';
      updateAdminPanelUI();
    } else {
      adminLoginError.style.display = 'block';
    }
  });

  adminPassInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      btnAdminLogin.click();
    }
  });

  // Handle Logout
  btnAdminLogout.addEventListener('click', () => {
    state.isLoggedIn = false;
    sessionStorage.setItem('moph_is_logged_in', 'false');
    updateAdminPanelUI();
  });

  // Admin Tab toggling
  let activeAdminTab = 'admin-tab-students';
  const adminTabMap = {
    'admin-tab-students': { name: 'ทำเนียบผู้เรียน', key: 'students' },
    'admin-tab-schedule': { name: 'ตารางเรียน', key: 'schedule' },
    'admin-tab-gallery': { name: 'โฟลเดอร์ภาพกิจกรรม', key: 'galleryFolders' },
    'admin-tab-settings': { name: 'ตั้งค่าระบบ & ภาพสไลด์', keys: ['settings', 'heroSlides'] }
  };

  adminTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTabId = btn.getAttribute('data-tab');
      if (activeAdminTab === targetTabId) return;

      const currentTabInfo = adminTabMap[activeAdminTab];
      let hasPendingChanges = false;
      if (currentTabInfo) {
        if (currentTabInfo.key && changes[currentTabInfo.key]) {
          hasPendingChanges = true;
        } else if (currentTabInfo.keys && currentTabInfo.keys.some(k => changes[k])) {
          hasPendingChanges = true;
        }
      }

      if (hasPendingChanges) {
        const confirmLeave = confirm(`⚠️ แท็บ "${currentTabInfo.name}" มีข้อมูลการเปลี่ยนแปลงที่ยังไม่ได้บันทึกลง Google Sheets\n\nต้องการสลับแท็บย่อยโดยไม่บันทึกใช่หรือไม่?`);
        if (!confirmLeave) {
          return; // ยกเลิกการเปลี่ยนแท็บ
        }
      }

      adminTabBtns.forEach(b => b.classList.remove('active'));
      adminTabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      const tabContent = document.getElementById(targetTabId);
      if (tabContent) {
        tabContent.classList.add('active');
      }
      activeAdminTab = targetTabId;
    });
  });

  // Render Admin: Students Table
  function renderAdminStudents() {
    adminStudentsTable.innerHTML = '';
    state.students.forEach((student, index) => {
      const tr = document.createElement('tr');
      const avatarUrl = student.image || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200';
      
      tr.innerHTML = `
        <td style="font-weight: 700; text-align: center;">${student.id}</td>
        <td><img src="${avatarUrl}" class="admin-thumb" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'"></td>
        <td style="font-weight: 600;">${student.name}</td>
        <td>${student.position}</td>
        <td>${student.organization}</td>
        <td>${student.tel || '—'}</td>
        <td class="admin-actions-cell" style="justify-content: center;">
          <button class="btn-icon btn-icon-edit" data-id="${student.id}" title="แก้ไขข้อมูล"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-icon-delete" data-id="${student.id}" title="ลบรายชื่อ"><i class="fa-solid fa-trash-can"></i></button>
        </td>
      `;
      adminStudentsTable.appendChild(tr);
    });
  }

  // Render Admin: Schedule Table
  function renderAdminSchedule() {
    adminScheduleTable.innerHTML = '';
    
    // Get admin filter values
    const searchInput = document.getElementById('admin-filter-search');
    const weekInput = document.getElementById('admin-filter-week');
    const lecturerInput = document.getElementById('admin-filter-lecturer');
    const locationInput = document.getElementById('admin-filter-location');
    
    const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const weekVal = weekInput ? weekInput.value : '';
    const lecturerVal = lecturerInput ? lecturerInput.value : '';
    const locationVal = locationInput ? locationInput.value : '';
    
    state.schedule.forEach(wk => {
      // Filter week
      if (weekVal && wk.week !== parseInt(weekVal)) return;
      
      wk.sessions.forEach((sess, sIdx) => {
        // Filter search keyword (subject, details, lecturers)
        if (searchVal) {
          const matchSubj = sess.subject && sess.subject.toLowerCase().includes(searchVal);
          const matchDetails = sess.details && sess.details.toLowerCase().includes(searchVal);
          const matchLect = sess.lecturers && sess.lecturers.some(l => l.toLowerCase().includes(searchVal));
          if (!matchSubj && !matchDetails && !matchLect) return;
        }
        
        // Filter lecturer
        if (lecturerVal) {
          if (!sess.lecturers || !sess.lecturers.includes(lecturerVal)) return;
        }
        
        // Filter location
        if (locationVal) {
          if (sess.location !== locationVal) return;
        }
        
        const tr = document.createElement('tr');
        const lecturersStr = sess.lecturers ? sess.lecturers.join(', ') : '-';
        
        const hasMaterial = sess.slide_url && sess.slide_url !== "-";
        const hasSummary = sess.summary_url && sess.summary_url !== "-";
        const hasOnepage = sess.onepage_url && sess.onepage_url !== "-";
        
        const isActive = isSessionCurrentlyActive(sess);
        const liveIndicatorHtml = isActive ? `
          <div style="margin-top: 0.25rem;">
            <span class="live-badge-glow" style="background-color: #e74c3c; border-color: rgba(255,255,255,0.2); font-size: 0.65rem; padding: 0.15rem 0.45rem;">🔴 Live</span>
          </div>
        ` : '';

        tr.innerHTML = `
          <td style="font-weight: 700; text-align: center;">
            สัปดาห์ที่ ${wk.week}
            ${isActive ? '<div style="font-size: 0.65rem; color: #e74c3c; font-weight: bold; margin-top: 0.25rem;">🔴 กำลังเรียน</div>' : ''}
          </td>
          <td>
            <div style="font-weight: 600; color: var(--primary);">${sess.day}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${sess.time}</div>
          </td>
          <td style="font-weight: 600; max-width: 250px;">
            <div>${sess.subject}</div>
            <div class="admin-status-icons" style="display: flex; gap: 0.5rem; margin-top: 0.35rem; align-items: center;">
              <span title="${hasMaterial ? 'มีลิงก์สไลด์แล้ว' : 'ไม่มีสไลด์'}" style="color: ${hasMaterial ? 'var(--accent)' : '#cbd5e1'}; font-size: 0.8rem;">
                <i class="fa-solid fa-chalkboard"></i>
              </span>
              <span title="${hasSummary ? 'มีลิงก์สรุปบทเรียนแล้ว' : 'ไม่มีสรุป'}" style="color: ${hasSummary ? '#2980b9' : '#cbd5e1'}; font-size: 0.8rem;">
                <i class="fa-solid fa-file-lines"></i>
              </span>
              <span title="${hasOnepage ? 'มีลิงก์ One Page แล้ว' : 'ไม่มี One Page'}" style="color: ${hasOnepage ? '#8e44ad' : '#cbd5e1'}; font-size: 0.8rem;">
                <i class="fa-solid fa-file-image"></i>
              </span>
            </div>
            ${liveIndicatorHtml}
          </td>
          <td>
            ${(() => {
              let lecturersHtml = '';
              if (sess.lecturers && sess.lecturers.length > 0) {
                const lecturerImagesList = splitLecturerImages(sess.lecturer_images);
                lecturersHtml = '<div style="display: flex; flex-direction: column; gap: 0.35rem;">';
                sess.lecturers.forEach((lName, idx) => {
                  if (lName === "-" || !lName.trim()) return;
                  
                  let imgUrl = "";
                  const lect = state.lecturers.find(lx => lx.name.trim() === lName.trim());
                  if (lecturerImagesList[idx]) {
                    imgUrl = lecturerImagesList[idx];
                  } else {
                    imgUrl = (lect && lect.image) ? lect.image : 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200';
                  }
                  
                  lecturersHtml += `
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
                      <img src="${imgUrl}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; object-position: top center; border: 1px solid var(--primary-light); box-shadow: var(--shadow-sm);" onerror="this.src='https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200'">
                      <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-main);">${lName}</span>
                    </div>
                  `;
                });
                lecturersHtml += '</div>';
              } else {
                lecturersHtml = '<span style="color: var(--text-muted); font-size: 0.85rem;">-</span>';
              }
              return lecturersHtml;
            })()}
          </td>
          <td>${sess.location}</td>
          <td class="admin-actions-cell" style="justify-content: center;">
            <button class="btn-icon btn-icon-edit-course" data-week="${wk.week}" data-day="${sess.day}" data-time="${sess.time}" title="แก้ไขวิชา"><i class="fa-solid fa-pen-to-square"></i></button>
            <button class="btn-icon btn-icon-delete-course" data-week="${wk.week}" data-day="${sess.day}" data-time="${sess.time}" title="ลบวิชา"><i class="fa-solid fa-trash-can"></i></button>
          </td>
        `;
        adminScheduleTable.appendChild(tr);
      });
    });
  }

  // Save Settings Clicked
  btnSaveSettings.addEventListener('click', async () => {
    // GAS URL ถูก hardcode แล้ว — ไม่ต้องรับจาก form
    state.settings.gasUrl = HARDCODED_GAS_URL;
    // รับค่าอื่นๆ จาก form ตามปกติ
    if (settingsGasUrl && settingsGasUrl.value.trim()) {
      state.settings.gasUrl = settingsGasUrl.value.trim(); // ยังให้ override ได้ถ้าต้องการ
    }
    state.settings.sheetUrl = settingsSheetUrl.value.trim();
    state.settings.driveFolderId = settingsDriveFolder.value.trim();
    
    if (settingsAdminPass.value.trim()) {
      state.settings.adminPassword = settingsAdminPass.value.trim();
    }
    
    saveState();
    
    // Push settings ไป Google Sheets ด้วยเพื่อให้ทุกคนใช้ร่วมกันได้
    if (state.settings.gasUrl) {
      try {
        changes.settings = true; // ตั้งค่าเปลี่ยนแปลง
        await syncLocalDataToSheets(false); // เรียกซิงค์เฉพาะ settings
      } catch (e) {
        hideActionLoader();
        alert('บันทึกการตั้งค่าในเครื่องแล้ว (Google Sheets ยังไม่ตอบสนอง ลอง Sync ทีหลัง)');
      }
    } else {
      alert('บันทึกการตั้งค่าลงในเครื่องคอมพิวเตอร์ของคุณแล้ว!');
    }
    
    updateAdminPanelUI();
    renderHeroSlideshow();
    renderAdminHeroSlides();
    renderGalleryFolders();
    renderAdminGalleryFolders();
  });


  // ==========================================
  // 12. Add/Edit Form Actions
  // ==========================================
  
  // Student Form Submits
  const studentForm = document.getElementById('student-edit-form');
  const btnAddStudent = document.getElementById('btn-add-student');

  btnAddStudent.addEventListener('click', () => {
    // Reset Form
    studentForm.reset();
    document.getElementById('form-student-id').value = '';
    document.getElementById('modal-student-form-title').textContent = 'เพิ่มประวัติผู้เข้าอบรมใหม่';
    openModal('modal-student-form');
  });

  // Edit Student Button Click
  adminStudentsTable.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-icon-edit');
    if (btn) {
      const id = parseInt(btn.getAttribute('data-id'));
      const student = state.students.find(s => s.id === id);
      if (student) {
        document.getElementById('form-student-id').value = student.id;
        document.getElementById('form-student-name').value = student.name;
        document.getElementById('form-student-pos').value = student.position;
        document.getElementById('form-student-org').value = student.organization;
        document.getElementById('form-student-tel').value = student.tel || '';
        document.getElementById('form-student-email').value = student.email || '';
        document.getElementById('form-student-avatar').value = student.image || '';
        document.getElementById('form-student-bio').value = student.bio || '';
        
        document.getElementById('modal-student-form-title').textContent = `แก้ไขข้อมูลของ: ${student.name}`;
        openModal('modal-student-form');
      }
    }
    
    // Delete Student Button Click
    const btnDel = e.target.closest('.btn-icon-delete');
    if (btnDel) {
      const id = parseInt(btnDel.getAttribute('data-id'));
      const sIdx = state.students.findIndex(s => s.id === id);
      if (sIdx !== -1) {
        if (confirm(`คุณต้องการลบรายชื่อของ "${state.students[sIdx].name}" ออกจากทำเนียบรุ่นใช่หรือไม่?`)) {
          state.students.splice(sIdx, 1);
          // Re-sort IDs to maintain sequential list
          state.students.forEach((s, idx) => s.id = idx + 1);
          saveState();
          renderStudents();
          renderAdminStudents();
          autoSyncIfConfigured('students');
        }
      }
    }
  });

  // Submit Student Form
  studentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idVal = document.getElementById('form-student-id').value;
    
    const studentData = {
      name: document.getElementById('form-student-name').value.trim(),
      position: document.getElementById('form-student-pos').value.trim(),
      organization: document.getElementById('form-student-org').value.trim(),
      tel: document.getElementById('form-student-tel').value.trim(),
      email: document.getElementById('form-student-email').value.trim(),
      image: document.getElementById('form-student-avatar').value.trim(),
      bio: document.getElementById('form-student-bio').value.trim()
    };

    if (idVal) {
      // Edit mode
      const id = parseInt(idVal);
      const sIdx = state.students.findIndex(s => s.id === id);
      if (sIdx !== -1) {
        state.students[sIdx] = { ...state.students[sIdx], ...studentData };
      }
    } else {
      // Add mode
      const newId = state.students.length > 0 ? Math.max(...state.students.map(s => s.id)) + 1 : 1;
      state.students.push({
        id: newId,
        ...studentData
      });
    }

    saveState();
    closeModal(document.getElementById('modal-student-form'));
    renderStudents();
    renderAdminStudents();
    autoSyncIfConfigured('students');
  });

  // Course Form Controller
  const courseForm = document.getElementById('course-edit-form');
  const btnAddCourse = document.getElementById('btn-add-course');

  btnAddCourse.addEventListener('click', () => {
    courseForm.reset();
    document.getElementById('form-course-id').value = '';
    if (document.getElementById('form-course-lecturer-images')) {
      document.getElementById('form-course-lecturer-images').value = '';
    }
    document.getElementById('modal-course-form-title').textContent = 'เพิ่มวิชาอบรมใหม่';
    openModal('modal-course-form');
  });

  // Edit Course clicks
  adminScheduleTable.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-icon-edit-course');
    if (btn) {
      const wkNum = parseInt(btn.getAttribute('data-week'));
      const day = btn.getAttribute('data-day');
      const time = btn.getAttribute('data-time');
      
      const wkIdx = state.schedule.findIndex(w => w.week === wkNum);
      if (wkIdx !== -1) {
        const sIdx = state.schedule[wkIdx].sessions.findIndex(s => s.day === day && s.time === time);
        if (sIdx !== -1) {
          const session = state.schedule[wkIdx].sessions[sIdx];
          
          document.getElementById('form-course-id').value = `${wkNum}-${sIdx}`;
          document.getElementById('form-course-week').value = wkNum;
          document.getElementById('form-course-day').value = session.day;
          document.getElementById('form-course-time').value = session.time;
          document.getElementById('form-course-subject').value = session.subject;
          document.getElementById('form-course-lecturer').value = session.lecturers ? session.lecturers.join(', ') : '';
          document.getElementById('form-course-location').value = session.location;
          document.getElementById('form-course-details').value = session.details || '';
          document.getElementById('form-course-slide').value = session.slide_url || '';
          document.getElementById('form-course-summary').value = session.summary_url || '';
          document.getElementById('form-course-onepage').value = session.onepage_url || '';
          if (document.getElementById('form-course-lecturer-images')) {
            document.getElementById('form-course-lecturer-images').value = session.lecturer_images || '';
          }
          
          document.getElementById('modal-course-form-title').textContent = 'แก้ไขข้อมูลรายละเอียดคาบวิชา';
          openModal('modal-course-form');
        }
      }
    }

    // Delete Course click
    const btnDel = e.target.closest('.btn-icon-delete-course');
    if (btnDel) {
      const wkNum = parseInt(btnDel.getAttribute('data-week'));
      const day = btnDel.getAttribute('data-day');
      const time = btnDel.getAttribute('data-time');

      const wkIdx = state.schedule.findIndex(w => w.week === wkNum);
      if (wkIdx !== -1) {
        const sIdx = state.schedule[wkIdx].sessions.findIndex(s => s.day === day && s.time === time);
        if (sIdx !== -1) {
          if (confirm(`คุณต้องการลบคาบวิชา "${state.schedule[wkIdx].sessions[sIdx].subject}" ออกจากตารางเรียนใช่หรือไม่?`)) {
            state.schedule[wkIdx].sessions.splice(sIdx, 1);
            saveState();
            
            // Re-update lists
            updateLecturersState();
            initFilterOptions();
            initFormAutocompleteDatalists();
            renderSchedule();
            renderAdminSchedule();
            renderLecturers();
            renderMaterials();
            autoSyncIfConfigured('schedule');
          }
        }
      }
    }
  });

  // Submit Course Form
  courseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idVal = document.getElementById('form-course-id').value;
    
    const weekVal = parseInt(document.getElementById('form-course-week').value);
    const lecturersList = document.getElementById('form-course-lecturer').value.split(',').map(l => l.trim()).filter(Boolean);
    
    const sessionData = {
      day: document.getElementById('form-course-day').value.trim(),
      time: document.getElementById('form-course-time').value.trim(),
      subject: document.getElementById('form-course-subject').value.trim(),
      lecturers: lecturersList,
      location: document.getElementById('form-course-location').value.trim(),
      details: document.getElementById('form-course-details').value.trim(),
      slide_url: document.getElementById('form-course-slide').value.trim(),
      summary_url: document.getElementById('form-course-summary').value.trim(),
      onepage_url: document.getElementById('form-course-onepage').value.trim(),
      lecturer_images: document.getElementById('form-course-lecturer-images') ? document.getElementById('form-course-lecturer-images').value.trim() : ""
    };

    if (idVal) {
      // Edit mode: idVal is "weekNum-sessionIndex"
      const [oldWk, sIdxStr] = idVal.split('-');
      const oldWkNum = parseInt(oldWk);
      const oldSessIdx = parseInt(sIdxStr);
      
      const oldWkIdx = state.schedule.findIndex(w => w.week === oldWkNum);
      
      if (oldWkNum === weekVal) {
        // Just update in-place
        if (oldWkIdx !== -1) {
          state.schedule[oldWkIdx].sessions[oldSessIdx] = sessionData;
        }
      } else {
        // Week changed, remove from old week, add to new week
        if (oldWkIdx !== -1) {
          state.schedule[oldWkIdx].sessions.splice(oldSessIdx, 1);
        }
        const newWkIdx = state.schedule.findIndex(w => w.week === weekVal);
        if (newWkIdx !== -1) {
          state.schedule[newWkIdx].sessions.push(sessionData);
        }
      }
    } else {
      // Add mode
      const wkIdx = state.schedule.findIndex(w => w.week === weekVal);
      if (wkIdx !== -1) {
        state.schedule[wkIdx].sessions.push(sessionData);
      }
    }

    saveState();
    closeModal(document.getElementById('modal-course-form'));
    
    updateLecturersState();
    initFilterOptions();
    renderSchedule();
    renderAdminSchedule();
    renderLecturers();
    renderMaterials();
    autoSyncIfConfigured('schedule');
  });

  // ==========================================
  // 12.3 Admin Gallery Folders CRUD
  // ==========================================
  const adminGalleryTable = document.getElementById('admin-gallery-folders-table-body');
  const btnAddGalleryFolder = document.getElementById('btn-add-gallery-folder');
  
  const folderForm = document.getElementById('gallery-folder-form') || document.getElementById('folder-edit-form');
  const folderModal = document.getElementById('modal-gallery-folder-form') || document.getElementById('modal-folder-form');

  function renderAdminGalleryFolders() {
    if (!adminGalleryTable) return;
    adminGalleryTable.innerHTML = '';
    
    state.galleryFolders.forEach((folder, idx) => {
      const tr = document.createElement('tr');
      const icon = folder.icon || 'fa-solid fa-folder-open';
      const colorBg = folder.color || 'rgba(15,76,58,0.1)';
      
      tr.innerHTML = `
        <td style="font-weight: 700; text-align: center;">${idx + 1}</td>
        <td style="text-align: center;">
          <div style="width: 32px; height: 32px; background: ${colorBg}; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; margin: 0 auto;">
            <i class="${icon}"></i>
          </div>
        </td>
        <td style="font-weight: 600;">${folder.name}</td>
        <td style="font-size: 0.8rem; font-family: monospace; color: var(--text-muted);">${folder.driveId}</td>
        <td class="admin-actions-cell" style="justify-content: center;">
          <button class="btn-icon btn-icon-edit-folder" data-id="${folder.id}" title="แก้ไขโฟลเดอร์"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-icon-delete-folder" data-id="${folder.id}" title="ลบโฟลเดอร์"><i class="fa-solid fa-trash-can"></i></button>
        </td>
      `;
      adminGalleryTable.appendChild(tr);
    });
  }

  if (btnAddGalleryFolder) {
    btnAddGalleryFolder.addEventListener('click', () => {
      if (folderForm) folderForm.reset();
      const formIdInput = document.getElementById('form-folder-id');
      if (formIdInput) formIdInput.value = '';
      
      const titleEl = document.getElementById('modal-gallery-folder-form-title') || document.getElementById('modal-folder-form-title');
      if (titleEl) titleEl.textContent = 'เพิ่มโฟลเดอร์ภาพกิจกรรมใหม่';
      
      const modalId = folderModal ? folderModal.id : 'modal-gallery-folder-form';
      openModal(modalId);
    });
  }

  if (adminGalleryTable) {
    adminGalleryTable.addEventListener('click', (e) => {
      const btnEdit = e.target.closest('.btn-icon-edit-folder');
      if (btnEdit) {
        const id = parseInt(btnEdit.getAttribute('data-id'));
        const folder = state.galleryFolders.find(f => f.id === id);
        if (folder) {
          const formIdInput = document.getElementById('form-folder-id');
          if (formIdInput) formIdInput.value = folder.id;
          
          const nameInput = document.getElementById('form-folder-name') || document.querySelector('#folder-edit-form #form-folder-name');
          if (nameInput) nameInput.value = folder.name;
          
          const driveIdInput = document.getElementById('form-folder-drive-id') || document.querySelector('#folder-edit-form #form-folder-drive-id');
          if (driveIdInput) driveIdInput.value = folder.driveId;
          
          const iconInput = document.getElementById('form-folder-icon') || document.querySelector('#folder-edit-form #form-folder-icon');
          if (iconInput) iconInput.value = folder.icon || '';
          
          const colorInput = document.getElementById('form-folder-color') || document.querySelector('#folder-edit-form #form-folder-color');
          if (colorInput) colorInput.value = folder.color || '';
          
          const pickerInput = document.getElementById('form-folder-color-picker') || document.querySelector('#folder-edit-form #form-folder-color-picker');
          if (pickerInput) pickerInput.value = folder.color || '#16a34a';

          const descInput = document.getElementById('form-folder-desc') || document.querySelector('#folder-edit-form #form-folder-desc');
          if (descInput) descInput.value = folder.desc || '';

          const titleEl = document.getElementById('modal-gallery-folder-form-title') || document.getElementById('modal-folder-form-title');
          if (titleEl) titleEl.textContent = `แก้ไขโฟลเดอร์: ${folder.name}`;
          
          const modalId = folderModal ? folderModal.id : 'modal-gallery-folder-form';
          openModal(modalId);
        }
      }

      const btnDel = e.target.closest('.btn-icon-delete-folder');
      if (btnDel) {
        const id = parseInt(btnDel.getAttribute('data-id'));
        const fIdx = state.galleryFolders.findIndex(f => f.id === id);
        if (fIdx !== -1) {
          if (confirm(`คุณต้องการลบโฟลเดอร์ "${state.galleryFolders[fIdx].name}" ใช่หรือไม่? (ภาพใน Google Drive จะไม่ถูกลบจริง)`)) {
            state.galleryFolders.splice(fIdx, 1);
            saveState();
            renderGalleryFolders();
            renderAdminGalleryFolders();
            autoSyncIfConfigured('galleryFolders');
          }
        }
      }
    });
  }

  // Handle color picker link
  const colorPicker = document.getElementById('form-folder-color-picker') || document.querySelector('#folder-edit-form #form-folder-color-picker');
  const colorText = document.getElementById('form-folder-color') || document.querySelector('#folder-edit-form #form-folder-color');
  if (colorPicker && colorText) {
    colorPicker.addEventListener('input', (e) => {
      colorText.value = e.target.value;
    });
    colorText.addEventListener('input', (e) => {
      if (e.target.value.match(/^#[0-9A-F]{6}$/i)) {
        colorPicker.value = e.target.value;
      }
    });
  }

  // Submit Folder Form
  if (folderForm) {
    folderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      // ดึง ID
      let idVal = "";
      const idInput = folderForm.querySelector('#form-folder-id');
      if (idInput) idVal = idInput.value;
      
      const nameInput = folderForm.querySelector('#form-folder-name');
      const driveInput = folderForm.querySelector('#form-folder-drive-id');
      const iconInput = folderForm.querySelector('#form-folder-icon');
      const colorInput = folderForm.querySelector('#form-folder-color');
      const descInput = folderForm.querySelector('#form-folder-desc');
      
      const folderData = {
        name: nameInput ? nameInput.value.trim() : "",
        driveId: driveInput ? driveInput.value.trim() : "",
        icon: iconInput ? iconInput.value.trim() : 'fa-solid fa-folder-open',
        color: colorInput ? colorInput.value.trim() : 'rgba(15,76,58,0.1)',
        desc: descInput ? descInput.value.trim() : ''
      };

      if (folderData.color.startsWith('#')) {
        const hex = folderData.color;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        folderData.color = `rgba(${r},${g},${b},0.12)`;
      }

      if (idVal) {
        const id = parseInt(idVal);
        const fIdx = state.galleryFolders.findIndex(f => f.id === id);
        if (fIdx !== -1) {
          state.galleryFolders[fIdx] = { ...state.galleryFolders[fIdx], ...folderData };
        }
      } else {
        const newId = state.galleryFolders.length > 0 ? Math.max(...state.galleryFolders.map(f => f.id)) + 1 : 1;
        state.galleryFolders.push({
          id: newId,
          ...folderData
        });
      }

      saveState();
      closeModal(folderModal);
      renderGalleryFolders();
      renderAdminGalleryFolders();
      autoSyncIfConfigured('galleryFolders');
    });
  }

  // Close form actions for custom buttons
  document.querySelectorAll('.modal-close-action').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(btn.closest('.modal-overlay'));
    });
  });


  // ==========================================
  // 12.4 Admin Hero Slides CRUD
  // ==========================================
  const adminSlidesList = document.getElementById('hero-slides-admin-list');
  const btnAddHeroSlide = document.getElementById('btn-add-hero-slide');
  
  const slideForm = document.getElementById('hero-slide-form') || document.getElementById('slide-edit-form');
  const slideModal = document.getElementById('modal-hero-slide-form') || document.getElementById('modal-slide-form');

  function renderAdminHeroSlides() {
    if (!adminSlidesList) return;
    adminSlidesList.innerHTML = '';

    if (state.heroSlides.length === 0) {
      adminSlidesList.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem; text-align: center;">ไม่มีภาพสไลด์ในขณะนี้</div>';
      return;
    }

    state.heroSlides.forEach((slide) => {
      const item = document.createElement('div');
      item.className = 'slide-admin-item';
      item.style.display = 'flex';
      item.style.alignItems = 'center';
      item.style.gap = '1rem';
      item.style.padding = '0.75rem';
      item.style.border = '1px solid var(--border-light)';
      item.style.borderRadius = 'var(--radius-md)';
      item.style.marginBottom = '0.5rem';
      item.style.background = '#fff';

      const thumbUrl = getGoogleDriveImageUrl(slide.url);

      item.innerHTML = `
        <img src="${thumbUrl}" style="width: 80px; height: 50px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-light);" onerror="this.src='logo_web.png'">
        <div style="flex: 1; min-width: 0;">
          <div style="font-weight: 600; font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${slide.caption || 'ไม่มีหัวข้อ'}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${slide.subtitle || 'ไม่มีคำบรรยายย่อย'}</div>
        </div>
        <div style="display: flex; gap: 0.25rem;">
          <button class="btn-icon btn-icon-edit-slide" data-id="${slide.id}" style="padding: 0.3rem;" title="แก้ไข"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-icon-delete-slide" data-id="${slide.id}" style="padding: 0.3rem;" title="ลบ"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      `;
      adminSlidesList.appendChild(item);
    });
  }

  if (btnAddHeroSlide) {
    btnAddHeroSlide.addEventListener('click', () => {
      if (slideForm) slideForm.reset();
      const formIdInput = slideForm ? slideForm.querySelector('#form-slide-id') : document.getElementById('form-slide-id');
      if (formIdInput) formIdInput.value = '';
      
      const previewBox = document.getElementById('slide-preview-box');
      if (previewBox) previewBox.style.display = 'none';

      const titleEl = document.getElementById('modal-hero-slide-form-title') || document.getElementById('modal-slide-form-title');
      if (titleEl) titleEl.textContent = 'เพิ่มรูปภาพสไลด์หน้าแรก';

      const modalId = slideModal ? slideModal.id : 'modal-hero-slide-form';
      openModal(modalId);
    });
  }

  if (adminSlidesList) {
    adminSlidesList.addEventListener('click', (e) => {
      const btnEdit = e.target.closest('.btn-icon-edit-slide');
      if (btnEdit) {
        const id = parseInt(btnEdit.getAttribute('data-id'));
        const slide = state.heroSlides.find(s => s.id === id);
        if (slide) {
          const formIdInput = slideForm ? slideForm.querySelector('#form-slide-id') : document.getElementById('form-slide-id');
          if (formIdInput) formIdInput.value = slide.id;

          const urlInput = slideForm ? slideForm.querySelector('#form-slide-url') : document.getElementById('form-slide-url');
          if (urlInput) urlInput.value = slide.url;

          const captionInput = slideForm ? slideForm.querySelector('#form-slide-caption') : document.getElementById('form-slide-caption');
          if (captionInput) captionInput.value = slide.caption || '';

          const subtitleInput = slideForm ? slideForm.querySelector('#form-slide-subtitle') : document.getElementById('form-slide-subtitle');
          if (subtitleInput) subtitleInput.value = slide.subtitle || '';

          const previewBox = document.getElementById('slide-preview-box');
          const previewImg = document.getElementById('slide-preview-img');
          if (previewBox && previewImg) {
            previewImg.src = getGoogleDriveImageUrl(slide.url);
            previewBox.style.display = 'block';
          }

          const titleEl = document.getElementById('modal-hero-slide-form-title') || document.getElementById('modal-slide-form-title');
          if (titleEl) titleEl.textContent = 'แก้ไขรูปภาพสไลด์หน้าแรก';

          const modalId = slideModal ? slideModal.id : 'modal-hero-slide-form';
          openModal(modalId);
        }
      }

      const btnDel = e.target.closest('.btn-icon-delete-slide');
      if (btnDel) {
        const id = parseInt(btnDel.getAttribute('data-id'));
        const sIdx = state.heroSlides.findIndex(s => s.id === id);
        if (sIdx !== -1) {
          if (confirm(`คุณต้องการลบภาพสไลด์นี้ใช่หรือไม่?`)) {
            state.heroSlides.splice(sIdx, 1);
            saveState();
            renderHeroSlideshow();
            renderAdminHeroSlides();
            autoSyncIfConfigured('heroSlides');
          }
        }
      }
    });
  }

  const btnPreviewSlide = document.getElementById('btn-preview-slide');
  if (btnPreviewSlide) {
    btnPreviewSlide.addEventListener('click', () => {
      const urlInput = slideForm ? slideForm.querySelector('#form-slide-url') : document.getElementById('form-slide-url');
      const previewBox = document.getElementById('slide-preview-box');
      const previewImg = document.getElementById('slide-preview-img');
      
      if (urlInput && urlInput.value.trim() && previewBox && previewImg) {
        previewImg.src = getGoogleDriveImageUrl(urlInput.value.trim());
        previewBox.style.display = 'block';
      } else {
        alert('กรุณากรอก URL รูปภาพก่อนดูตัวอย่าง');
      }
    });
  }

  if (slideForm) {
    slideForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      let idVal = "";
      const idInput = slideForm.querySelector('#form-slide-id');
      if (idInput) idVal = idInput.value;
      
      const urlInput = slideForm.querySelector('#form-slide-url');
      const captionInput = slideForm.querySelector('#form-slide-caption');
      const subtitleInput = slideForm.querySelector('#form-slide-subtitle');
      
      const slideData = {
        url: urlInput ? urlInput.value.trim() : "",
        caption: captionInput ? captionInput.value.trim() : '',
        subtitle: subtitleInput ? subtitleInput.value.trim() : ''
      };

      if (idVal) {
        const id = parseInt(idVal);
        const sIdx = state.heroSlides.findIndex(s => s.id === id);
        if (sIdx !== -1) {
          state.heroSlides[sIdx] = { ...state.heroSlides[sIdx], ...slideData };
        }
      } else {
        const newId = state.heroSlides.length > 0 ? Math.max(...state.heroSlides.map(s => s.id)) + 1 : 1;
        state.heroSlides.push({
          id: newId,
          ...slideData
        });
      }

      saveState();
      closeModal(slideModal);
      renderHeroSlideshow();
      renderAdminHeroSlides();
      autoSyncIfConfigured('heroSlides');
    });
  }


  // ==========================================
  // 13. Google Sheets Synchronization Client
  // ==========================================
  const actionLoading = document.getElementById('action-loading');
  const actionLoadingText = document.getElementById('action-loading-text');

  function showActionLoader(text) {
    actionLoadingText.textContent = text;
    actionLoading.classList.add('active');
  }

  function hideActionLoader() {
    actionLoading.classList.remove('active');
  }

  // Smart Fetch helper: tries standard fetch first, then falls back to JSONP on GET requests (CORS bypass)
  async function smartFetch(gasUrl, action, extraParams = {}) {
    const cb = Date.now();
    const queryParams = new URLSearchParams({ action, _cb: cb, ...extraParams }).toString();
    const requestUrl = `${gasUrl}${gasUrl.indexOf('?') === -1 ? '?' : '&'}${queryParams}`;
    
    // 1. Try standard CORS fetch first
    try {
      const response = await fetch(requestUrl, { credentials: 'omit' }); // Omit credentials to avoid multi-login redirection
      if (response.ok) {
        const resData = await response.json();
        if (resData && (resData.status === 'success' || resData.status === 'error')) {
          return resData;
        }
      }
    } catch (e) {
      console.warn("Standard fetch failed, trying JSONP fallback...", e);
    }
    
    // 2. Fallback to JSONP for GET read actions
    if (action === 'read') {
      return new Promise((resolve, reject) => {
        const callbackName = `moph_jsonp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const script = document.createElement('script');
        script.crossOrigin = "anonymous"; // Request without cookies to avoid multi-login redirection
        
        window[callbackName] = (data) => {
          document.body.removeChild(script);
          delete window[callbackName];
          resolve(data);
        };
        
        script.onerror = (err) => {
          document.body.removeChild(script);
          delete window[callbackName];
          reject(new Error("JSONP request failed (CORS / network error)"));
        };
        
        const jsonpParams = new URLSearchParams({ action, _cb: cb, callback: callbackName, ...extraParams }).toString();
        script.src = `${gasUrl}${gasUrl.indexOf('?') === -1 ? '?' : '&'}${jsonpParams}`;
        document.body.appendChild(script);
        
        // Timeout after 10 seconds
        setTimeout(() => {
          if (window[callbackName]) {
            document.body.removeChild(script);
            delete window[callbackName];
            reject(new Error("Request timed out (10s)"));
          }
        }, 10000);
      });
    }
    
    throw new Error("Failed to communicate with Google Sheets. Please check your network or GAS deployment.");
  }

  // TEST CONNECTION
  btnTestConn.addEventListener('click', async () => {
    const url = settingsGasUrl.value.trim();
    if (!url) {
      alert('กรุณากรอก Google Apps Script Web App URL ก่อนกดทดสอบ');
      return;
    }

    showActionLoader('กำลังดึงข้อมูลและทดสอบความเชื่อมต่อจาก Google Sheets...');
    
    try {
      const resData = await smartFetch(url, 'read');
      if (resData.status === 'success') {
        if (resData.data.students && Array.isArray(resData.data.students) && resData.data.students.length > 0) {
          state.students = resData.data.students;
        }
        if (resData.data.schedule && Array.isArray(resData.data.schedule) && resData.data.schedule.length > 0) {
          state.schedule = resData.data.schedule;
        }
        if (resData.data.galleryFolders && Array.isArray(resData.data.galleryFolders) && resData.data.galleryFolders.length > 0) {
          state.galleryFolders = resData.data.galleryFolders;
        }
        if (resData.data.heroSlides && Array.isArray(resData.data.heroSlides) && resData.data.heroSlides.length > 0) {
          state.heroSlides = resData.data.heroSlides;
        }

        saveState();
        updateLecturersState();
        initFilterOptions();
        initFormAutocompleteDatalists();
        
        // Re-render all views
        renderSchedule();
        renderStudents();
        renderLecturers();
        renderGalleryFolders();
        renderHeroSlideshow();
        renderAdminGalleryFolders();
        renderAdminHeroSlides();
        renderMaterials();
        
        alert('เชื่อมต่อสำเร็จ! ดึงข้อมูลทำเนียบรุ่น ตารางเรียน และกิจกรรมล่าสุดเรียบร้อยแล้ว');
      } else {
        throw new Error(resData.message || 'โครงสร้างผลลัพธ์ไม่ถูกต้อง');
      }
    } catch (err) {
      console.error(err);
      alert(`การเชื่อมต่อล้มเหลว: ${err.message}\n(หมายเหตุ: ระบบยังทำงานแบบออฟไลน์ด้วยข้อมูลเริ่มต้นของคุณได้ตามปกติ)`);
    } finally {
      hideActionLoader();
      updateAdminPanelUI();
    }
  });

  // SYNC NOW (PUSH DATA - อัปเดตเฉพาะส่วนที่เปลี่ยนแปลงเพื่อประสิทธิภาพความเร็ว)
  async function syncLocalDataToSheets(forcedAll = false) {
    const isForced = (forcedAll === true);
    const url = state.settings.gasUrl;
    if (!url) {
      alert('กรุณาตั้งค่า Google Apps Script Web App URL ก่อนในแท็บการตั้งค่า');
      navigateTo('admin-page');
      document.querySelector('.admin-tab-btn[data-tab="admin-tab-settings"]').click();
      return;
    }

    const payload = { action: 'write' };
    const whatToSaveText = [];

    if (isForced || changes.students) {
      payload.students = state.students;
      whatToSaveText.push('ทำเนียบผู้เรียน');
    }
    if (isForced || changes.schedule) {
      payload.schedule = state.schedule;
      whatToSaveText.push('ตารางเรียน');
    }
    if (isForced || changes.galleryFolders) {
      payload.galleryFolders = state.galleryFolders;
      whatToSaveText.push('โฟลเดอร์ภาพกิจกรรม');
    }
    if (isForced || changes.heroSlides) {
      payload.heroSlides = state.heroSlides;
      whatToSaveText.push('ภาพสไลด์หน้าแรก');
    }
    if (isForced || changes.settings) {
      payload.settings = [
        { key: 'adminPassword', value: state.settings.adminPassword },
        { key: 'sheetUrl', value: state.settings.sheetUrl },
        { key: 'driveFolderId', value: state.settings.driveFolderId },
        { key: 'gasUrl', value: state.settings.gasUrl }
      ];
      whatToSaveText.push('ตั้งค่าระบบ');
    }

    if (whatToSaveText.length === 0) {
      alert('ไม่มีข้อมูลการแก้ไขใดๆ ที่รอการบันทึก');
      return;
    }

    showActionLoader(`กำลังส่งข้อมูล (${whatToSaveText.join(', ')}) ไปยัง Google Sheets...`);
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        credentials: 'omit',
        headers: {
          'Content-Type': 'text/plain'
        },
        body: JSON.stringify(payload)
      });
      
      // ล้างสถานะการเปลี่ยนแปลงในส่วนที่ซิงค์สำเร็จ
      if (isForced) {
        changes.students = false;
        changes.schedule = false;
        changes.galleryFolders = false;
        changes.heroSlides = false;
        changes.settings = false;
      } else {
        if (payload.hasOwnProperty('students')) changes.students = false;
        if (payload.hasOwnProperty('schedule')) changes.schedule = false;
        if (payload.hasOwnProperty('galleryFolders')) changes.galleryFolders = false;
        if (payload.hasOwnProperty('heroSlides')) changes.heroSlides = false;
        if (payload.hasOwnProperty('settings')) changes.settings = false;
      }

      hasUnsavedChanges = Object.values(changes).some(v => v === true);
      updateSyncBannerWarning();
      alert(`บันทึกข้อมูล (${whatToSaveText.join(', ')}) ลง Google Sheets เรียบร้อยแล้ว!`);
      
    } catch (err) {
      console.error(err);
      alert(`การอัปโหลดข้อมูลล้มเหลว: ${err.message}`);
    } finally {
      hideActionLoader();
    }
  }

  // Auto sync helper (ยกเลิกการส่งอัปเดตทันที เปลี่ยนเป็นแจ้งเตือนให้แอดมินกดบันทึกเองในภายหลัง)
  function autoSyncIfConfigured(type) {
    if (type && changes.hasOwnProperty(type)) {
      changes[type] = true;
    }
    hasUnsavedChanges = true;
    updateSyncBannerWarning();
  }

  btnPushLocalData.addEventListener('click', () => syncLocalDataToSheets(true));
  btnSyncNow.addEventListener('click', () => syncLocalDataToSheets(false));

  // ผูกปุ่มบันทึกข้อมูลเฉพาะส่วน (Granular Sync)
  const btnSaveStudentsSync = document.getElementById('btn-save-students-sync');
  const btnSaveScheduleSync = document.getElementById('btn-save-schedule-sync');
  const btnSaveGallerySync = document.getElementById('btn-save-gallery-sync');
  const btnSaveSlidesSync = document.getElementById('btn-save-slides-sync');

  if (btnSaveStudentsSync) {
    btnSaveStudentsSync.addEventListener('click', () => {
      changes.students = true;
      syncLocalDataToSheets(false);
    });
  }
  if (btnSaveScheduleSync) {
    btnSaveScheduleSync.addEventListener('click', () => {
      changes.schedule = true;
      syncLocalDataToSheets(false);
    });
  }
  if (btnSaveGallerySync) {
    btnSaveGallerySync.addEventListener('click', () => {
      changes.galleryFolders = true;
      syncLocalDataToSheets(false);
    });
  }
  if (btnSaveSlidesSync) {
    btnSaveSlidesSync.addEventListener('click', () => {
      changes.heroSlides = true;
      syncLocalDataToSheets(false);
    });
  }

  // ดึงข้อมูลอัตโนมัติจาก Google Sheets ทุกครั้งที่โหลดหน้า — ใช้ HARDCODED_GAS_URL เสมอ
  async function autoFetchFromSheets() {
    const gasUrl = HARDCODED_GAS_URL || state.settings.gasUrl;
    if (!gasUrl) return;
    
    const syncEl = document.getElementById('sync-status-text');
    if (syncEl) syncEl.innerHTML = 'กำลังเชื่อมต่อและดึงข้อมูลจาก Google Sheets... <i class="fa-solid fa-circle-notch fa-spin"></i>';
    
    try {
      const resData = await smartFetch(gasUrl, 'read');
      if (resData.status === 'success') {
        let updated = false;
        if (resData.data.students && Array.isArray(resData.data.students) && resData.data.students.length > 0) {
          state.students = resData.data.students;
          updated = true;
        }
        if (resData.data.schedule && Array.isArray(resData.data.schedule) && resData.data.schedule.length > 0) {
          state.schedule = resData.data.schedule;
          updated = true;
        }
        if (resData.data.galleryFolders && Array.isArray(resData.data.galleryFolders) && resData.data.galleryFolders.length > 0) {
          state.galleryFolders = resData.data.galleryFolders;
          updated = true;
        }
        if (resData.data.heroSlides && Array.isArray(resData.data.heroSlides) && resData.data.heroSlides.length > 0) {
          state.heroSlides = resData.data.heroSlides;
          updated = true;
        }
        
        if (resData.data.settings && Array.isArray(resData.data.settings)) {
          resData.data.settings.forEach(row => {
            if (row.key === 'adminPassword' && row.value) state.settings.adminPassword = row.value;
            if (row.key === 'sheetUrl' && row.value) state.settings.sheetUrl = row.value;
            if (row.key === 'driveFolderId' && row.value) state.settings.driveFolderId = row.value;
            if (row.key === 'gasUrl' && row.value) state.settings.gasUrl = row.value;
          });
        }
        
        saveState();
        updateLecturersState();
        initFilterOptions();
        
        renderSchedule();
        renderStudents();
        renderLecturers();
        renderGalleryFolders();
        renderHeroSlideshow();
        renderAdminGalleryFolders();
        renderAdminHeroSlides();
        renderMaterials();
        
        if (syncEl) {
          const sheetLink = state.settings.sheetUrl
            ? `<a href="${state.settings.sheetUrl}" target="_blank" style="color:var(--primary)">เปิด Google Sheet <i class="fa-solid fa-up-right-from-square"></i></a>`
            : '';
          syncEl.innerHTML = `เชื่อมต่อ Google Sheets สำเร็จ ${updated ? '(อัปเดตข้อมูลแล้ว)' : '(ใช้ข้อมูลเดิม)'} ${sheetLink}`;
        }
      }
    } catch (e) {
      console.warn("ดึงข้อมูลจาก Google Sheets ไม่สำเร็จ ใช้ข้อมูลในเครื่องแทน", e);
      if (syncEl) syncEl.innerHTML = 'ไม่สามารถเชื่อมต่อ Google Sheets (ใช้ข้อมูลสำรองอยู่ในเครื่อง)';
    }
  }

  // ==========================================
  // 14. Initial App Boot
  // ==========================================
  
  updateLecturersState();
  initFilterOptions();
  initFormAutocompleteDatalists();
  
  renderSchedule();
  renderStudents();
  renderLecturers();
  renderGalleryFolders();
  renderHeroSlideshow();
  renderAdminGalleryFolders();
  renderAdminHeroSlides();
  renderMaterials();
  
  updateAdminPanelUI();
  
  checkActiveSession();
  setInterval(checkActiveSession, 60000);
  
  autoFetchFromSheets();

});
