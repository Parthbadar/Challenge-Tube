const mongoose = require("mongoose");

const discussionSchema = new mongoose.Schema(
{
user: {
type: mongoose.Schema.Types.ObjectId,
ref: "User",
required: true
},


    challenge: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Challenge",
        required: true
    },

    message: {
        type: String,
        required: true,
        trim: true
    }
},
{
    timestamps: true
}


);

const Discussion = mongoose.model(
"Discussion",
discussionSchema
);

module.exports = Discussion;
