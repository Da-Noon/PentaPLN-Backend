import mongoose from "mongoose";

const user = new mongoose.Schema (
    {
        username: {
            type: String,
            require: true
        },
        password: {
            type: String,
            require: true
        }
})

const dataUser = mongoose.model("DataUser", user);

export default dataUser;