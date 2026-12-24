export const workerApiLinks = {
  auth: {
    forgetPassword: "send-reset-password-email",
    resetPassword: "reset-password",
    sendResetEmail: "send-reset-email",
  },
  certificate: {
    generateCertificate: 'certificate/generate'
  },
  email: {
    sendOtp: "/email-otp",
  },
  transcription: {
    audioToText: "transcribe/audioToText",
    lessonTranscript: "transcript/lessons",
  },
  payment: {
    settlePayment: "payment/settle-payment",
  },
  cloudinary: {
    deleteAssets: "cloudinary/delete-assets",
  },
  doubt: {
    refundIfUnanswered: "doubt/refund-if-unanswered",
    openRoomJob: "doubt/create-room"
  },
};
