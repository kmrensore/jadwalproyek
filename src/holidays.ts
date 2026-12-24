// ============================================================================
// DATABASE HARI LIBUR NASIONAL (TANGGAL MERAH) & HARI BESAR INDONESIA
// ============================================================================

export interface HolidayInfo {
  name: string;
  isHoliday: boolean; // true = Tanggal Merah / Libur Resmi Nasional, false = Hari Besar Nasional Non-Libur
  isJointLeave?: boolean;
}

const FIXED_ANNUAL_HOLIDAYS: Record<string, HolidayInfo> = {
  '01-01': { name: 'Tahun Baru Masehi', isHoliday: true },
  '04-21': { name: 'Hari Kartini', isHoliday: false },
  '05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '05-02': { name: 'Hari Pendidikan Nasional', isHoliday: false },
  '05-20': { name: 'Hari Kebangkitan Nasional', isHoliday: false },
  '06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '08-17': { name: 'Hari Kemerdekaan RI (HUT RI)', isHoliday: true },
  '10-01': { name: 'Hari Kesaktian Pancasila', isHoliday: false },
  '10-02': { name: 'Hari Batik Nasional', isHoliday: false },
  '10-28': { name: 'Hari Sumpah Pemuda', isHoliday: false },
  '11-10': { name: 'Hari Pahlawan Nasional', isHoliday: false },
  '12-22': { name: 'Hari Ibu Nasional', isHoliday: false },
  '12-25': { name: 'Hari Raya Natal', isHoliday: true },
};

// Daftar Hari Libur Bergerak (Kalender Hijriah, Saka, Kongzili & Kristiani 2025, 2026, 2027)
const DYNAMIC_HOLIDAYS: Record<string, HolidayInfo> = {
  // Tahun 2026 (SKB 3 Menteri)
  '2026-01-01': { name: 'Tahun Baru 2026 Masehi', isHoliday: true },
  '2026-01-16': { name: "Isra Mi'raj Nabi Muhammad SAW", isHoliday: true },
  '2026-02-17': { name: 'Tahun Baru Imlek 2577 Kongzili', isHoliday: true },
  '2026-03-20': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', isHoliday: true },
  '2026-03-21': { name: 'Hari Raya Idul Fitri 1447 H (Hari ke-1)', isHoliday: true },
  '2026-03-22': { name: 'Hari Raya Idul Fitri 1447 H (Hari ke-2)', isHoliday: true },
  '2026-04-03': { name: 'Wafat Yesus Kristus (Jumat Agung)', isHoliday: true },
  '2026-04-05': { name: 'Hari Raya Paskah', isHoliday: false },
  '2026-05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '2026-05-14': { name: 'Kenaikan Yesus Kristus', isHoliday: true },
  '2026-05-27': { name: 'Hari Raya Idul Adha 1447 H', isHoliday: true },
  '2026-05-31': { name: 'Hari Raya Waisak 2570 BE', isHoliday: true },
  '2026-06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '2026-06-16': { name: 'Tahun Baru Islam 1448 H', isHoliday: true },
  '2026-08-17': { name: 'Hari Kemerdekaan RI ke-81', isHoliday: true },
  '2026-08-25': { name: 'Maulid Nabi Muhammad SAW', isHoliday: true },
  '2026-12-25': { name: 'Hari Raya Natal', isHoliday: true },

  // Tahun 2025
  '2025-01-01': { name: 'Tahun Baru 2025 Masehi', isHoliday: true },
  '2025-01-27': { name: "Isra Mi'raj Nabi Muhammad SAW", isHoliday: true },
  '2025-01-29': { name: 'Tahun Baru Imlek 2576 Kongzili', isHoliday: true },
  '2025-03-29': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1947)', isHoliday: true },
  '2025-03-31': { name: 'Hari Raya Idul Fitri 1446 H', isHoliday: true },
  '2025-04-01': { name: 'Hari Raya Idul Fitri 1446 H (Hari ke-2)', isHoliday: true },
  '2025-04-18': { name: 'Wafat Yesus Kristus', isHoliday: true },
  '2025-05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '2025-05-12': { name: 'Hari Raya Waisak 2569 BE', isHoliday: true },
  '2025-05-29': { name: 'Kenaikan Yesus Kristus', isHoliday: true },
  '2025-06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '2025-06-07': { name: 'Hari Raya Idul Adha 1446 H', isHoliday: true },
  '2025-06-27': { name: 'Tahun Baru Islam 1447 H', isHoliday: true },
  '2025-08-17': { name: 'Hari Kemerdekaan RI ke-80', isHoliday: true },
  '2025-09-05': { name: 'Maulid Nabi Muhammad SAW', isHoliday: true },
  '2025-12-25': { name: 'Hari Raya Natal', isHoliday: true },

  // Tahun 2027
  '2027-01-01': { name: 'Tahun Baru 2027 Masehi', isHoliday: true },
  '2027-01-06': { name: "Isra Mi'raj Nabi Muhammad SAW", isHoliday: true },
  '2027-02-06': { name: 'Tahun Baru Imlek 2578 Kongzili', isHoliday: true },
  '2027-03-09': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', isHoliday: true },
  '2027-03-10': { name: 'Hari Raya Idul Fitri 1448 H', isHoliday: true },
  '2027-03-26': { name: 'Wafat Yesus Kristus', isHoliday: true },
  '2027-05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '2027-05-06': { name: 'Kenaikan Yesus Kristus', isHoliday: true },
  '2027-05-17': { name: 'Hari Raya Idul Adha 1448 H', isHoliday: true },
  '2027-05-20': { name: 'Hari Raya Waisak 2571 BE', isHoliday: true },
  '2027-06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '2027-06-06': { name: 'Tahun Baru Islam 1449 H', isHoliday: true },
  '2027-08-15': { name: 'Maulid Nabi Muhammad SAW', isHoliday: true },
  '2027-08-17': { name: 'Hari Kemerdekaan RI ke-82', isHoliday: true },
  '2027-12-25': { name: 'Hari Raya Natal', isHoliday: true },
};

export function getHolidayInfo(dateStr: string): HolidayInfo | null {
  if (!dateStr) return null;
  if (DYNAMIC_HOLIDAYS[dateStr]) {
    return DYNAMIC_HOLIDAYS[dateStr];
  }
  const mmDd = dateStr.slice(5);
  if (FIXED_ANNUAL_HOLIDAYS[mmDd]) {
    return FIXED_ANNUAL_HOLIDAYS[mmDd];
  }
  return null;
}

export function getAttendanceDayOffName(date: string, workDaysPerWeek: number): string | null {
  const holiday = getHolidayInfo(date);
  if (holiday?.isHoliday) return holiday.name;
  const dayOfWeek = new Date(date + 'T00:00:00').getDay();
  if (dayOfWeek === 0) return 'Hari Minggu';
  if (dayOfWeek === 6 && workDaysPerWeek <= 5) return 'Hari Sabtu';
  return null;
}
