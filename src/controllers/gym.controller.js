const GymProfile = require('../models/GymProfile');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/gym/profile
// @access All
const getGymProfile = async (req, res) => {
  try {
    let gym = await GymProfile.findOne();

    if (!gym) {
      gym = await GymProfile.create({
        name: 'ZimFit Gym',
        address: '',
        phone: '',
      });
    }

    return sendSuccess(res, 200, 'Gym profile fetched', { gym });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/gym/profile
// @access Admin
const updateGymProfile = async (req, res) => {
  try {
    const { name, address, phone } = req.body;

    let gym = await GymProfile.findOne();

    if (!gym) {
      gym = await GymProfile.create({ name, address, phone });
    } else {
      gym.name = name || gym.name;
      gym.address = address || gym.address;
      gym.phone = phone || gym.phone;
      await gym.save();
    }

    return sendSuccess(res, 200, 'Gym profile updated', { gym });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getGymProfile,
  updateGymProfile,
};