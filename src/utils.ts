/**
 * Converts various Google Drive share links into a direct, embeddable image link.
 * This function is now strict: it only processes valid Google Drive links.
 * For any other URL, it returns an empty string, which will cause a placeholder to be shown.
 * A more reliable thumbnail link is used to avoid Google's interstitial "virus scan" pages.
 * @param url The Google Drive share link.
 * @returns A direct image link or an empty string if the URL is not a valid Google Drive link.
 */
export const convertGoogleDriveLink = (url: string): string => {
  if (!url || typeof url !== 'string') {
    return '';
  }

  let fileId = null;

  // Attempt to extract File ID from various known Google Drive URL formats.

  // Standard format: https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  const fileDMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch && fileDMatch[1]) {
    fileId = fileDMatch[1];
  }

  // Older format: https://drive.google.com/open?id=FILE_ID
  if (!fileId) {
    const openIdMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
    if (openIdMatch && openIdMatch[1]) {
      fileId = openIdMatch[1];
    }
  }

  // Handle cases where a direct link (uc) might have been pasted.
  if (!fileId) {
    const ucIdMatch = url.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/);
    if (ucIdMatch && ucIdMatch[1]) {
      fileId = ucIdMatch[1];
    }
  }

  // Handle cases where a thumbnail link might have already been pasted.
  if (!fileId) {
    const thumbIdMatch = url.match(/drive\.google\.com\/thumbnail\?.*id=([a-zA-Z0-9_-]+)/);
    if (thumbIdMatch && thumbIdMatch[1]) {
      fileId = thumbIdMatch[1];
    }
  }

  // If a file ID was successfully extracted, construct the new, reliable URL.
  if (fileId) {
    // Using lh3.googleusercontent.com is often more reliable for direct image embedding
    // as it bypasses some of the interstitial pages or virus scan warnings.
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }

  // If no valid Google Drive file ID can be extracted, return an empty string.
  return '';
};

/**
 * Generates a URL to create a new Google Calendar event.
 * Dates should be in "YYYY-MM-DD" format.
 * @param title The title of the event.
 * @param startDate The start date of the event.
 * @param details Optional details or description for the event.
 * @returns A URL string for creating the Google Calendar event.
 */
export const generateGoogleCalendarLink = (title: string, startDate: string, details?: string): string => {
  // Google Calendar expects dates in YYYYMMDD format without hyphens for all-day events.
  const formattedStartDate = startDate.replace(/-/g, '');

  // The end date is the day after the start date to make it a proper all-day event.
  const date = new Date(startDate);
  date.setDate(date.getDate() + 1);
  const formattedEndDate = date.toISOString().split('T')[0].replace(/-/g, '');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formattedStartDate}/${formattedEndDate}`,
  });

  if (details) {
    params.append('details', details);
  }

  return `https://www.google.com/calendar/render?${params.toString()}`;
};

/**
 * Formats an ISO date string (YYYY-MM-DD) to a display date string (DD/MM/YYYY).
 */
export const formatDisplayDate = (isoDate?: string): string => {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
};

/**
 * Parses a display date string (DD/MM/YYYY) into an ISO date string (YYYY-MM-DD).
 */
export const parseDisplayDate = (displayDate: string): string => {
  if (!displayDate) return '';
  const [day, month, year] = displayDate.split('/');
  if (!day || !month || !year) return displayDate;
  // Ensure we have 4 digit year and 2 digit month/day
  const fDay = day.padStart(2, '0');
  const fMonth = month.padStart(2, '0');
  const fYear = year.length === 2 ? `20${year}` : year;
  return `${fYear}-${fMonth}-${fDay}`;
};

/**
 * Automatically adds slashes as the user types a date in DD/MM/YYYY format.
 */
export const autoMaskDate = (value: string): string => {
  // Remove all non-digit characters
  const cleanValue = value.replace(/\D/g, '').slice(0, 8);

  if (cleanValue.length <= 2) {
    return cleanValue;
  } else if (cleanValue.length <= 4) {
    return `${cleanValue.slice(0, 2)}/${cleanValue.slice(2)}`;
  } else {
    return `${cleanValue.slice(0, 2)}/${cleanValue.slice(2, 4)}/${cleanValue.slice(4)}`;
  }
};

/**
 * Returns the number of days in a given month and year.
 */
export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month + 1, 0).getDate();
};

/**
 * Returns the day of the week (0-6) of the first day of a given month and year.
 */
export const getFirstDayOfMonth = (year: number, month: number): number => {
  return new Date(year, month, 1).getDay();
};
