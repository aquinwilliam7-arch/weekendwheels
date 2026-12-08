
const transporter = require("../config/mailer");

const sendEmail = async (email, otp) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Your Login OTP - Weekend Wheels",

    text: `Your OTP is ${otp}. It is valid for 5 minutes. Do not share it with anyone.`,

    html: `
      <h2>Weekend Wheels Login Verification</h2>
      <p>Your login verification OTP is:</p>
      <h1>${otp}</h1>
      <p>This OTP is valid for 5 minutes.</p>
      <p>Do not share this OTP with anyone.</p>
    `,
  });
};

module.exports = sendEmail;
