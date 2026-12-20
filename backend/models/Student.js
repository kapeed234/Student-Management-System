const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        reg: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        department: {
            type: String,
            required: true
        },
        year: {
            type: String,
            required: true
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);