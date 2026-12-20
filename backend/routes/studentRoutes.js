const express = require('express');
const router = express.Router();

const Student = require('../models/Student');


// GET ALL STUDENTS
router.get('/', async (req, res) => {
    try {
        const students = await Student.find().sort({ createdAt: -1 });

        res.status(200).json(students);

    } catch (error) {
        res.status(500).json({
            message: 'Unable to fetch students.'
        });
    }
});


// ADD NEW STUDENT
router.post('/', async (req, res) => {
    try {
        const { name, reg, department, year, email } = req.body;

        // Check required fields
        if (!name || !reg || !department || !year || !email) {
            return res.status(400).json({
                message: 'All student fields are required.'
            });
        }

        // Check duplicate register number
        const existingStudent = await Student.findOne({
            reg: reg.trim()
        });

        if (existingStudent) {
            return res.status(409).json({
                message: 'Register number already exists. Please enter a different register number.'
            });
        }

        const student = await Student.create({
            name: name.trim(),
            reg: reg.trim(),
            department: department.trim(),
            year: year.trim(),
            email: email.trim().toLowerCase()
        });

        res.status(201).json(student);

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Register number already exists.'
            });
        }

        res.status(500).json({
            message: 'Unable to add student.'
        });
    }
});


// UPDATE STUDENT
router.put('/:id', async (req, res) => {
    try {
        const { name, reg, department, year, email } = req.body;

        if (!name || !reg || !department || !year || !email) {
            return res.status(400).json({
                message: 'All student fields are required.'
            });
        }

        // Check whether another student uses this register number
        const existingStudent = await Student.findOne({
            reg: reg.trim(),
            _id: { $ne: req.params.id }
        });

        if (existingStudent) {
            return res.status(409).json({
                message: 'This register number belongs to another student.'
            });
        }

        const student = await Student.findByIdAndUpdate(
            req.params.id,
            {
                name: name.trim(),
                reg: reg.trim(),
                department: department.trim(),
                year: year.trim(),
                email: email.trim().toLowerCase()
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student not found.'
            });
        }

        res.status(200).json(student);

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Register number already exists.'
            });
        }

        res.status(500).json({
            message: 'Unable to update student.'
        });
    }
});


// DELETE STUDENT
router.delete('/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);

        if (!student) {
            return res.status(404).json({
                message: 'Student not found.'
            });
        }

        res.status(200).json({
            message: 'Student deleted successfully.'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Unable to delete student.'
        });
    }
});


module.exports = router;