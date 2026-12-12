const Booking = require("../models/Booking");
const BikeAvailabilityBlock = require("../models/BikeAvailabilityBlock");

function toLocalDayKey(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysToDayKey(dayKey, days) {
  const date = new Date(`${dayKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return toLocalDayKey(date);
}

/**
 * Rental overlap condition per specification:
 * existingPickupDate < newReturnDate AND existingReturnDate > newPickupDate
 */
function rentalRangesOverlap(existingStart, existingEnd, newStart, newEnd) {
  const eStart = toLocalDayKey(existingStart);
  const eEnd = toLocalDayKey(existingEnd);
  const nStart = toLocalDayKey(newStart);
  const nEnd = toLocalDayKey(newEnd);
  if (!eStart || !eEnd || !nStart || !nEnd) return false;
  return eStart < nEnd && eEnd > nStart;
}

/**
 * Date blocks cover inclusive calendar days [blockStart .. blockEnd],
 * represented as half-open interval [blockStart, blockEnd + 1 day) against rentals [pickup, return).
 */
function blockOverlapsRental(blockStart, blockEnd, rentalStart, rentalEnd) {
  const bStart = toLocalDayKey(blockStart);
  const bEndExclusive = addDaysToDayKey(toLocalDayKey(blockEnd), 1);
  const rStart = toLocalDayKey(rentalStart);
  const rEnd = toLocalDayKey(rentalEnd);
  if (!bStart || !bEndExclusive || !rStart || !rEnd) return false;
  return bStart < rEnd && bEndExclusive > rStart;
}

function blocksOverlapInclusive(blockAStart, blockAEnd, blockBStart, blockBEnd) {
  const aStart = toLocalDayKey(blockAStart);
  const aEnd = toLocalDayKey(blockAEnd);
  const bStart = toLocalDayKey(blockBStart);
  const bEnd = toLocalDayKey(blockBEnd);
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return aStart <= bEnd && aEnd >= bStart;
}

/**
 * Returns conflicting active booking and/or admin block for a rental interval [startDate, endDate).
 */
async function findRentalConflicts({ bikeIds, startDate, endDate, excludeBookingId = null }) {
  const bookingQuery = {
    bike: { $in: bikeIds },
    status: { $in: ["Pending", "Confirmed"] },
    paymentStatus: { $nin: ["Failed", "Refunded"] },
  };
  if (excludeBookingId) {
    bookingQuery._id = { $ne: excludeBookingId };
  }

  const [activeBookings, blocks] = await Promise.all([
    Booking.find(bookingQuery)
      .populate("bike", "name")
      .populate("user", "fullName email phone")
      .lean(),
    BikeAvailabilityBlock.find({ bike: { $in: bikeIds } })
      .populate("bike", "name")
      .lean(),
  ]);

  const conflictingBooking =
    activeBookings.find((booking) =>
      rentalRangesOverlap(booking.startDate, booking.endDate, startDate, endDate)
    ) || null;

  const conflictingBlock =
    blocks.find((block) =>
      blockOverlapsRental(block.startDate, block.endDate, startDate, endDate)
    ) || null;

  return { conflictingBooking, conflictingBlock };
}

async function findConflictsForBlock({
  bikeId,
  startDate,
  endDate,
  excludeBlockId = null,
}) {
  const blockQuery = { bike: bikeId };
  if (excludeBlockId) {
    blockQuery._id = { $ne: excludeBlockId };
  }

  const [activeBookings, existingBlocks] = await Promise.all([
    Booking.find({
      bike: bikeId,
      status: { $in: ["Pending", "Confirmed"] },
      paymentStatus: { $nin: ["Failed", "Refunded"] },
    })
      .populate("user", "fullName email phone")
      .lean(),
    BikeAvailabilityBlock.find(blockQuery).lean(),
  ]);

  const conflictingBookings = activeBookings.filter((booking) =>
    blockOverlapsRental(startDate, endDate, booking.startDate, booking.endDate)
  );

  const conflictingBlocks = existingBlocks.filter((block) =>
    blocksOverlapInclusive(block.startDate, block.endDate, startDate, endDate)
  );

  return { conflictingBookings, conflictingBlocks };
}

module.exports = {
  toLocalDayKey,
  addDaysToDayKey,
  rentalRangesOverlap,
  blockOverlapsRental,
  blocksOverlapInclusive,
  findRentalConflicts,
  findConflictsForBlock,
};
