import { jsPDF } from "jspdf";

function formatCurrency(amount) {
  const num = Math.round(Number(amount) || 0);
  return `Rs. ${num.toLocaleString("en-IN")}`;
}

function formatDate(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function downloadBookingInvoice({ payment, bookings = [], user, booking }) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;

  const resolvedPayment = payment || booking?.payment || {};
  const resolvedUser = user || booking?.user || {};
  const resolvedBookings =
    Array.isArray(bookings) && bookings.length > 0
      ? bookings
      : booking
      ? [booking]
      : [];

  const invoiceNumber =
    resolvedPayment.receipt ||
    (booking?._id ? `INV-${String(booking._id).slice(-8).toUpperCase()}` : `INV-${Date.now()}`);

  const invoiceDate = formatDate(
    resolvedPayment.paidAt ||
      booking?.createdAt ||
      resolvedBookings[0]?.createdAt ||
      new Date()
  );

  const pickupLocation =
    resolvedPayment.pickupLocation ||
    booking?.pickupLocation ||
    resolvedBookings[0]?.pickupLocation ||
    "Ernakulam";

  const startDate = formatDate(
    resolvedPayment.startDate || booking?.startDate || resolvedBookings[0]?.startDate
  );
  const endDate = formatDate(
    resolvedPayment.endDate || booking?.endDate || resolvedBookings[0]?.endDate
  );
  const totalDays =
    resolvedPayment.totalDays ||
    booking?.totalDays ||
    resolvedBookings[0]?.totalDays ||
    1;

  const razorpayPaymentId =
    resolvedPayment.razorpayPaymentId ||
    booking?.razorpayPaymentId ||
    "N/A";
  const razorpayOrderId =
    resolvedPayment.razorpayOrderId ||
    booking?.razorpayOrderId ||
    "N/A";

  // Header Banner
  doc.setFillColor(23, 32, 51);
  doc.rect(0, 0, pageWidth, 96, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("WEEKEND WHEELS", margin, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(200, 208, 220);
  doc.text("RENT. RIDE. EXPLORE.", margin, 62);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 87, 27);
  doc.text("TAX INVOICE", pageWidth - margin, 44, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(220, 226, 235);
  doc.text(`Invoice #: ${invoiceNumber}`, pageWidth - margin, 60, { align: "right" });
  doc.text(`Date: ${invoiceDate}`, pageWidth - margin, 74, { align: "right" });

  let y = 126;

  // Billed To & Payment Meta
  doc.setTextColor(23, 32, 51);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("BILLED TO", margin, y);
  doc.text("PAYMENT & TRIP DETAILS", margin + contentWidth / 2 + 12, y);

  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(60, 70, 85);

  const leftLines = [
    resolvedUser.fullName || "Weekend Wheels Rider",
    resolvedUser.email || "",
    resolvedUser.phone ? `Phone: ${resolvedUser.phone}` : "",
    resolvedUser.drivingLicence ? `DL: ${resolvedUser.drivingLicence}` : "",
  ].filter(Boolean);

  const rightLines = [
    `Pickup Hub: ${pickupLocation}`,
    `Rental Period: ${startDate} to ${endDate} (${totalDays} day${totalDays > 1 ? "s" : ""})`,
    `Payment ID: ${razorpayPaymentId}`,
    `Order ID: ${razorpayOrderId}`,
  ];

  const maxInfoRows = Math.max(leftLines.length, rightLines.length);
  for (let i = 0; i < maxInfoRows; i += 1) {
    if (leftLines[i]) {
      doc.text(leftLines[i], margin, y + i * 15);
    }
    if (rightLines[i]) {
      doc.text(rightLines[i], margin + contentWidth / 2 + 12, y + i * 15);
    }
  }

  y += maxInfoRows * 15 + 24;

  // Vehicles Table Header
  doc.setFillColor(244, 246, 248);
  doc.rect(margin, y, contentWidth, 26, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(80, 90, 105);
  doc.text("VEHICLE", margin + 10, y + 17);
  doc.text("CATEGORY", margin + 225, y + 17);
  doc.text("RATE / DAY", margin + 320, y + 17);
  doc.text("DAYS", margin + 405, y + 17);
  doc.text("TOTAL", pageWidth - margin - 10, y + 17, { align: "right" });

  y += 26;

  // Build line items (from payment.bikes or resolvedBookings)
  const lineItems =
    Array.isArray(resolvedPayment.bikes) && resolvedPayment.bikes.length > 0
      ? resolvedPayment.bikes.map((item, idx) => {
          const matchedBooking = resolvedBookings[idx];
          return {
            name: item.name || matchedBooking?.bike?.name || "Booked Vehicle",
            category: matchedBooking?.bike?.category || "Two-Wheeler",
            dailyRate: item.dailyRate || matchedBooking?.bike?.price || 0,
            days: totalDays,
            total: item.lineSubtotal ?? (item.dailyRate || 0) * totalDays,
          };
        })
      : resolvedBookings.map((b) => ({
          name: b.bike?.name || "Weekend Wheels Bike",
          category: b.bike?.category || "Two-Wheeler",
          dailyRate:
            b.bike?.price ??
            Math.round((b.totalAmount || 0) / Math.max(1, b.totalDays || 1)),
          days: b.totalDays || 1,
          total:
            b.bike?.price !== undefined
              ? b.bike.price * (b.totalDays || 1)
              : b.totalAmount || 0,
        }));

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 35, 45);

  lineItems.forEach((item) => {
    doc.text(String(item.name).slice(0, 34), margin + 10, y + 18);
    doc.text(String(item.category), margin + 225, y + 18);
    doc.text(formatCurrency(item.dailyRate), margin + 320, y + 18);
    doc.text(String(item.days), margin + 405, y + 18);
    doc.text(formatCurrency(item.total), pageWidth - margin - 10, y + 18, {
      align: "right",
    });

    doc.setDrawColor(232, 236, 240);
    doc.line(margin, y + 28, pageWidth - margin, y + 28);
    y += 28;
  });

  y += 22;

  // Pricing Breakdown Box
  const subtotal =
    resolvedPayment.subtotalAmount ??
    lineItems.reduce((sum, item) => sum + (item.total || 0), 0);
  const gst =
    resolvedPayment.gstAmount ?? Math.round(subtotal * 0.18);
  const discount = resolvedPayment.discountAmount ?? 0;
  const grandTotal =
    resolvedPayment.amount ??
    booking?.totalAmount ??
    Math.max(0, subtotal + gst - discount);

  const summaryX = pageWidth - margin - 230;
  const summaryWidth = 230;

  doc.setFontSize(9.5);
  doc.setTextColor(80, 90, 105);
  doc.text("Rental Subtotal", summaryX, y);
  doc.setTextColor(23, 32, 51);
  doc.text(formatCurrency(subtotal), pageWidth - margin, y, { align: "right" });

  y += 18;
  doc.setTextColor(80, 90, 105);
  doc.text("GST (18%)", summaryX, y);
  doc.setTextColor(23, 32, 51);
  doc.text(formatCurrency(gst), pageWidth - margin, y, { align: "right" });

  if (discount > 0) {
    y += 18;
    doc.setTextColor(33, 150, 83);
    doc.text(
      `Discount${resolvedPayment.couponCode ? ` (${resolvedPayment.couponCode})` : ""}`,
      summaryX,
      y
    );
    doc.text(`-${formatCurrency(discount)}`, pageWidth - margin, y, {
      align: "right",
    });
  }

  y += 14;
  doc.setFillColor(255, 245, 240);
  doc.rect(summaryX - 10, y, summaryWidth + 10, 34, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(217, 75, 24);
  doc.text("TOTAL PAID", summaryX, y + 21);
  doc.setTextColor(255, 87, 27);
  doc.text(formatCurrency(grandTotal), pageWidth - margin - 6, y + 21, {
    align: "right",
  });

  // Footer
  const footerY = 770;
  doc.setDrawColor(232, 236, 240);
  doc.line(margin, footerY - 18, pageWidth - margin, footerY - 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(120, 130, 145);
  doc.text(
    "Thank you for riding with Weekend Wheels! Please carry your original Driving Licence at pickup.",
    margin,
    footerY
  );
  doc.text(
    "Support: support@weekendwheels.com | Generated electronically",
    margin,
    footerY + 14
  );

  doc.save(`WeekendWheels-Invoice-${invoiceNumber}.pdf`);
}
