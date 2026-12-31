
const { randomUUID } = require("crypto");
const configureCloudinary = require("../config/cloudinary");

const uploadToCloudinary = (cloudinary, file) => {
  return new Promise((resolve, reject) => {
    const publicId = randomUUID();

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "nammaCivic/complaints",
        public_id: publicId,
        resource_type: "image",
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    stream.end(file.buffer);
  });
};

const uploadComplaintImages = async (req, res) => {
  const uploadedImages = [];

  try {
    if (!req.files || req.files.length < 2) {
      return res.status(400).json({
        success: false,
        message: "At least two complaint images are required.",
      });
    }

    if (req.files.length > 5) {
      return res.status(400).json({
        success: false,
        message: "A maximum of five images is allowed.",
      });
    }

    const cloudinary = configureCloudinary();

    for (const file of req.files) {
      const image = await uploadToCloudinary(cloudinary, file);
      uploadedImages.push(image);
    }

    return res.status(201).json({
      success: true,
      message: "Complaint images uploaded successfully.",
      data: {
        images: uploadedImages,
      },
    });
  } catch (error) {
    console.error("Complaint image upload error:", error.message);

    // Remove already-uploaded images if a later upload fails.
    if (uploadedImages.length > 0) {
      try {
        const cloudinary = configureCloudinary();

        await Promise.allSettled(
          uploadedImages.map((image) =>
            cloudinary.uploader.destroy(image.publicId, {
              resource_type: "image",
            })
          )
        );
      } catch (cleanupError) {
        console.error(
          "Cloudinary cleanup error:",
          cleanupError.message
        );
      }
    }

    return res.status(500).json({
      success: false,
      message: "Unable to upload complaint images. Please try again.",
    });
  }
};

module.exports = {
  uploadComplaintImages,
};
