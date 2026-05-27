/**
 * Google Apps Script Proxy for MOPH-High (นบส.สธ.) Class 7
 * 
 * วิธีติดตั้ง:
 * 1. เปิด Google Sheets สเปรดชีตของคุณ
 * 2. ไปที่เมนู "ส่วนขยาย" (Extensions) > "Apps Script"
 * 3. ลบโค้ดเดิมทั้งหมดทิ้ง แล้วคัดลอกโค้ดนี้ไปวางแทน
 * 4. กดบันทึก (รูปแผ่นดิสก์)
 * 5. กดปุ่ม "การใช้งานจริง" (Deploy) > "การใช้งานจริงรายการใหม่" (New Deployment)
 * 6. เลือกประเภทเป็น "เว็บแอป" (Web App)
 * 7. ตั้งค่า:
 *    - คำอธิบาย: นบส.สธ. รุ่นที่ 7 API
 *    - เรียกใช้ในฐานะ: ฉัน (อีเมลของคุณ)
 *    - ผู้มีสิทธิ์เข้าถึง: ทุกคน (Anyone)
 * 8. กด "การใช้งานจริง" (Deploy) และคัดลอก URL ของเว็บแอปที่ได้ ไปใส่ในหน้าแอดมินของเว็บไซต์
 */

function doGet(e) {
  var action = e.parameter.action || 'read';
  var folderId = e.parameter.folderId || ''; // โฟลเดอร์ Google Drive ภาพกิจกรรม
  var callback = e.parameter.callback || '';
  
  if (action === 'read') {
    return handleRead(folderId, callback);
  }
  
  return createJSONOutput({ status: 'error', message: 'การดำเนินการไม่ถูกต้อง (Invalid action)' }, callback);
}

function doPost(e) {
  try {
    var postData = JSON.parse(e.postData.contents);
    var action = postData.action;
    
    if (action === 'write') {
      return handleWrite(postData);
    }
    
    return createJSONOutput({ status: 'error', message: 'การดำเนินการไม่ถูกต้อง (Invalid action)' });
  } catch (error) {
    return createJSONOutput({ status: 'error', message: 'เกิดข้อผิดพลาดในการประมวลผลข้อมูล: ' + error.toString() });
  }
}

// --------------------------------------------------------------------------
// 1. ตรวจสอบและดึงข้อมูลจากชีต (Read Operation)
// --------------------------------------------------------------------------
function handleRead(folderId, callback) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // ตรวจสอบหรือสร้างชีตเริ่มต้น
  var studentSheet = getOrCreateSheet(ss, 'Students', ['id', 'name', 'position', 'organization', 'image', 'bio', 'email', 'tel']);
  var scheduleSheet = getOrCreateSheet(ss, 'Schedule', ['week', 'day', 'time', 'subject', 'lecturers', 'location', 'details', 'slide_url', 'summary_url', 'onepage_url', 'lecturer_images']);
  var settingsSheet = getOrCreateSheet(ss, 'Settings', ['key', 'value']);
  var foldersSheet = getOrCreateSheet(ss, 'GalleryFolders', ['id', 'name', 'driveId', 'icon', 'color', 'desc']);
  var slidesSheet = getOrCreateSheet(ss, 'HeroSlides', ['id', 'url', 'caption', 'subtitle']);
  
  var students = readSheetData(studentSheet);
  var rawSchedule = readSheetData(scheduleSheet);
  var settings = readSheetData(settingsSheet);
  var galleryFolders = readSheetData(foldersSheet);
  var heroSlides = readSheetData(slidesSheet);

  // ดึงข้อมูลการตั้งค่า Folder ID หากไม่ได้ส่งมาทาง Parameter
  if (!folderId) {
    var folderSetting = settings.find(function(s) { return s.key === 'driveFolderId'; });
    if (folderSetting) {
      folderId = folderSetting.value;
    }
  }

  // แปลงโครงสร้างข้อมูลตารางเรียน (Schedule)
  var schedule = structureSchedule(rawSchedule);
  
  // ดึงภาพจากโฟลเดอร์ Google Drive (ถ้ามีการระบุ Folder ID และแชร์เป็นสาธารณะแล้ว)
  var gallery = [];
  if (folderId) {
    gallery = getDriveImages(folderId);
  }

  return createJSONOutput({
    status: 'success',
    data: {
      students: students,
      schedule: schedule,
      gallery: gallery,
      galleryFolders: galleryFolders,
      heroSlides: heroSlides,
      settings: settings
    }
  }, callback);
}

// --------------------------------------------------------------------------
// 2. เขียนข้อมูลทดแทนลงชีต (Write/Sync Operation)
// --------------------------------------------------------------------------
function handleWrite(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. บันทึกข้อมูลทำเนียบรุ่น (Students)
  if (data.students) {
    var studentSheet = ss.getSheetByName('Students') || ss.insertSheet('Students');
    studentSheet.clear();
    
    var headers = ['id', 'name', 'position', 'organization', 'image', 'bio', 'email', 'tel'];
    studentSheet.appendRow(headers);
    
    data.students.forEach(function(s) {
      studentSheet.appendRow([
        s.id,
        s.name || '',
        s.position || '',
        s.organization || '',
        s.image || '',
        s.bio || '',
        s.email || '',
        s.tel || ''
      ]);
    });
  }
  
  // 2. บันทึกข้อมูลตารางเรียน (Schedule)
  if (data.schedule) {
    var scheduleSheet = ss.getSheetByName('Schedule') || ss.insertSheet('Schedule');
    scheduleSheet.clear();
    
    var scheduleHeaders = ['week', 'day', 'time', 'subject', 'lecturers', 'location', 'details', 'slide_url', 'summary_url', 'onepage_url', 'lecturer_images'];
    scheduleSheet.appendRow(scheduleHeaders);
    
    // คลี่โครงสร้าง JSON ซ้อน (Nested Sessions) ให้กลายเป็นตารางแถวเดี่ยว
    data.schedule.forEach(function(wk) {
      if (wk.sessions) {
        wk.sessions.forEach(function(sess) {
          scheduleSheet.appendRow([
            wk.week,
            sess.day || '',
            sess.time || '',
            sess.subject || '',
            sess.lecturers ? sess.lecturers.join(', ') : '',
            sess.location || '',
            sess.details || '',
            sess.slide_url || '',
            sess.summary_url || '',
            sess.onepage_url || '',
            sess.lecturer_images || ''
          ]);
        });
      }
    });
  }

  // 3. บันทึกข้อมูลโฟลเดอร์ภาพกิจกรรม (Gallery Folders)
  if (data.galleryFolders) {
    var foldersSheet = ss.getSheetByName('GalleryFolders') || ss.insertSheet('GalleryFolders');
    foldersSheet.clear();
    
    var folderHeaders = ['id', 'name', 'driveId', 'icon', 'color', 'desc'];
    foldersSheet.appendRow(folderHeaders);
    
    data.galleryFolders.forEach(function(f) {
      foldersSheet.appendRow([
        f.id,
        f.name || '',
        f.driveId || '',
        f.icon || '',
        f.color || '',
        f.desc || ''
      ]);
    });
  }

  // 4. บันทึกข้อมูลสไลด์โชว์หน้าแรก (Hero Slides)
  if (data.heroSlides) {
    var slidesSheet = ss.getSheetByName('HeroSlides') || ss.insertSheet('HeroSlides');
    slidesSheet.clear();
    
    var slideHeaders = ['id', 'url', 'caption', 'subtitle'];
    slidesSheet.appendRow(slideHeaders);
    
    data.heroSlides.forEach(function(s) {
      slidesSheet.appendRow([
        s.id,
        s.url || '',
        s.caption || '',
        s.subtitle || ''
      ]);
    });
  }

  // 5. บันทึก Settings (adminPassword, sheetUrl, driveFolderId ฯลฯ)
  if (data.settings && Array.isArray(data.settings)) {
    var settingsSheet = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
    // อ่านข้อมูล settings ที่มีอยู่เดิมก่อน
    var existingData = {};
    var existingRows = settingsSheet.getDataRange().getValues();
    if (existingRows.length > 1) {
      for (var i = 1; i < existingRows.length; i++) {
        if (existingRows[i][0]) {
          existingData[existingRows[i][0]] = i + 1; // row number (1-indexed)
        }
      }
    } else if (existingRows.length === 0) {
      settingsSheet.appendRow(['key', 'value']);
    }
    
    // อัปเดตหรือเพิ่ม settings rows
    data.settings.forEach(function(item) {
      if (!item.key) return;
      if (existingData[item.key]) {
        // อัปเดต row ที่มีอยู่
        settingsSheet.getRange(existingData[item.key], 2).setValue(item.value || '');
      } else {
        // เพิ่ม row ใหม่
        settingsSheet.appendRow([item.key, item.value || '']);
      }
    });
  }

  return createJSONOutput({
    status: 'success',
    message: 'ซิงค์ข้อมูลทำเนียบรุ่น ตารางอบรม ภาพกิจกรรม และการตั้งค่าลงใน Google Sheet เรียบร้อยแล้ว'
  });
}

// --------------------------------------------------------------------------
// ฟังก์ชันเสริม (Helper Functions)
// --------------------------------------------------------------------------

// ตรวจสอบชีต ถ้าไม่มีให้สร้างใหม่พร้อมหัวตาราง
function getOrCreateSheet(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
  }
  return sheet;
}

// อ่านข้อมูลชีตแล้วแปลงเป็น Array ของ Object
function readSheetData(sheet) {
  var data = [];
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return data; // มีแต่หัวตาราง
  
  var headers = rows[0];
  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    var record = {};
    var hasContent = false;
    
    for (var j = 0; j < headers.length; j++) {
      var val = row[j];
      record[headers[j]] = val;
      if (val !== '') hasContent = true;
    }
    
    if (hasContent) {
      data.push(record);
    }
  }
  return data;
}

// แปลงตารางแบน (Flat rows) ในชีตให้กลับเป็นสัปดาห์อบรมที่มี Sessions ข้างใน
function structureSchedule(flatSchedule) {
  var weeksMap = {};
  
  flatSchedule.forEach(function(row) {
    var wk = parseInt(row.week);
    if (isNaN(wk)) return;
    
    if (!weeksMap[wk]) {
      weeksMap[wk] = {
        week: wk,
        dates: getWeekDateRange(wk), // หาช่วงวันที่อัตโนมัติหากไม่มีระบุ
        mode: wk === 1 || wk === 10 ? "Onsite" : (wk === 5 ? "Onsite (ศึกษาดูงาน)" : "Online"),
        location: wk === 1 || wk === 10 ? "โรงแรม ทีเค. พาเลซ กรุงเทพฯ" : (wk === 5 ? "โรงแรม ฮอลิเดย์ อินน์ ระยอง" : "ออนไลน์ผ่าน Zoom"),
        sessions: []
      };
    }
    
    // แปลงสตริงวิทยากรกลับเป็น Array
    var lecturersArr = [];
    if (row.lecturers) {
      lecturersArr = row.lecturers.split(',').map(function(l) { return l.trim(); }).filter(Boolean);
    }
    
    weeksMap[wk].sessions.push({
      day: row.day,
      time: row.time,
      subject: row.subject,
      lecturers: lecturersArr,
      location: row.location,
      details: row.details,
      slide_url: row.slide_url,
      summary_url: row.summary_url,
      onepage_url: row.onepage_url,
      lecturer_images: row.lecturer_images || ''
    });
  });
  
  return Object.values(weeksMap).sort(function(a,b) { return a.week - b.week; });
}

// ดึงรายการภาพจากโฟลเดอร์ Google Drive
function getDriveImages(folderId) {
  var gallery = [];
  try {
    var folder = DriveApp.getFolderById(folderId);
    var files = folder.getFiles();
    var count = 1;
    
    while (files.hasNext()) {
      var file = files.next();
      var mime = file.getMimeType();
      
      // ดึงเฉพาะไฟล์รูปภาพ
      if (mime.indexOf('image/') !== -1) {
        var fileId = file.getId();
        // ลิงก์ตรงสำหรับนำมารันในแท็ก <img>
        var imgUrl = 'https://docs.google.com/uc?export=download&id=' + fileId;
        
        // แยกแท็ก/หมวดหมู่จากชื่อไฟล์หรือกำหนดเริ่มต้น
        var category = 'all';
        if (file.getName().toLowerCase().indexOf('psychology') !== -1) {
          category = 'psychology';
        } else if (file.getName().toLowerCase().indexOf('orient') !== -1) {
          category = 'orientation';
        } else if (file.getName().toLowerCase().indexOf('open') !== -1) {
          category = 'opening';
        }
        
        gallery.push({
          id: count++,
          category: category,
          filename: file.getName(),
          desc: file.getDescription() || 'ภาพกิจกรรม นบส.สธ. รุ่นที่ 7',
          image_url: imgUrl
        });
      }
    }
  } catch (error) {
    Logger.log('Error accessing Drive folder: ' + error.toString());
  }
  return gallery;
}

// ฟังก์ชันระบุระยะเวลาอบรมรายสัปดาห์
function getWeekDateRange(wk) {
  var dates = [
    "",
    "18 - 22 พฤษภาคม 2569",
    "25 - 29 พฤษภาคม 2569",
    "1 - 5 มิถุนายน 2569",
    "8 - 12 มิถุนายน 2569",
    "15 - 19 มิถุนายน 2569",
    "22 - 26 มิถุนายน 2569",
    "29 มิถุนายน - 3 กรกฎาคม 2569",
    "6 - 10 กรกฎาคม 2569",
    "13 - 17 กรกฎาคม 2569",
    "20 - 24 กรกฎาคม 2569"
  ];
  return dates[wk] || "";
}

// สร้างการส่งออกข้อมูลแบบ JSON และแก้ปัญหา CORS (รองรับ JSONP Callback)
function createJSONOutput(obj, callback) {
  var jsonString = JSON.stringify(obj);
  if (callback) {
    var output = ContentService.createTextOutput(callback + '(' + jsonString + ');');
    output.setMimeType(ContentService.MimeType.JAVASCRIPT);
    return output;
  } else {
    var output = ContentService.createTextOutput(jsonString);
    output.setMimeType(ContentService.MimeType.JSON);
    return output;
  }
}
