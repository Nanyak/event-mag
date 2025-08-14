import { NOT_FOUND, OK, CREATED } from "../constants/http";
import UserModel from "../models/user.model";
import appAssert from "../utils/appAssert";
import catchErrors from "../utils/catchErrors";

export const getUserByIdHandler = catchErrors(async (req, res) => {
    const user = await UserModel.findById(req.params.id);
    appAssert(user, NOT_FOUND, "User not found");
    return res.status(OK).json(user.omitPassword());
});

export const getAllUsersHandler = catchErrors(async (req, res) => {
    const users = await UserModel.find();
    return res.status(OK).json(users.map(u => u.omitPassword()));
});

export const createUserHandler = catchErrors(async (req, res) => {
    const user = new UserModel(req.body);
    await user.save();
    return res.status(CREATED).json(user.omitPassword());
});

export const updateUserHandler = catchErrors(async (req, res) => {
    const user = await UserModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    appAssert(user, NOT_FOUND, "User not found");
    return res.status(OK).json(user.omitPassword());
});

export const deleteUserHandler = catchErrors(async (req, res) => {
    const user = await UserModel.findByIdAndDelete(req.params.id);
    appAssert(user, NOT_FOUND, "User not found");
    return res.status(OK).json({ success: true });
});
  