"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.lawyerServices = void 0;
const http_status_codes_1 = require("http-status-codes");
const AppError_1 = __importDefault(require("../../errorHelpers/AppError"));
const lawyer_model_1 = require("./lawyer.model");
const QueryBuilder_1 = require("../../utils/QueryBuilder");
const constants_1 = require("../../constants");
const client_model_1 = require("../client/client.model");
const user_model_1 = require("../user/user.model");
const user_interface_1 = require("../user/user.interface");
const getPopularLawyers = () => __awaiter(void 0, void 0, void 0, function* () {
    return lawyer_model_1.LawyerProfileModel.find({ isPopular: true, isProfileVisible: { $ne: false } })
        .populate('userId', 'email profilePhoto isActive')
        .populate('specialties', 'title icon')
        .select('profile_Details lawyerDetails quialification designation per_consultation_fee avarage_rating appointments_Count totalReviews isPopular isSpecial isProfileVisible userId specialties')
        .sort({ avarage_rating: -1 })
        .limit(20);
});
const getAllLawyers = (query) => __awaiter(void 0, void 0, void 0, function* () {
    // Build initial filter for categories, specialties, services
    const initialFilter = {};
    if (query.includeHidden !== 'true') {
        initialFilter.isProfileVisible = { $ne: false };
    }
    // Handle category filtering - use string IDs since DB has strings
    if (query.categories) {
        const categoryIds = query.categories.split(',').map(id => id.trim());
        initialFilter.categories = { $in: categoryIds };
    }
    // Handle specialty filtering
    if (query.specialties) {
        const specialtyIds = query.specialties.split(',').map(id => id.trim());
        initialFilter.specialties = { $in: specialtyIds };
    }
    // Handle service filtering
    if (query.services) {
        const serviceIds = query.services.split(',').map(id => id.trim());
        initialFilter.services = { $in: serviceIds };
    }
    // Handle consultation fee filtering
    if (query.minFee || query.maxFee) {
        initialFilter.per_consultation_fee = {};
        if (query.minFee) {
            initialFilter.per_consultation_fee.$gte = Number(query.minFee);
        }
        if (query.maxFee) {
            initialFilter.per_consultation_fee.$lte = Number(query.maxFee);
        }
    }
    // Handle rating filtering - range based (e.g., rating=3 matches 3.0-3.99)
    if (query.avarage_rating) {
        const rating = Number(query.avarage_rating);
        initialFilter.avarage_rating = {
            $gte: rating,
            $lt: rating + 1
        };
    }
    // Create query with initial filter
    const lawyers = lawyer_model_1.LawyerProfileModel.find(initialFilter)
        .populate('userId', 'email profilePhoto isActive isOnline lastSeen')
        .populate('specialties', 'title')
        .populate('categories', 'name slug icon imageUrl _id')
        .select('profile_Details lawyerDetails per_consultation_fee avarage_rating totalReviews isPopular isSpecial isOnline isProfileVisible userId specialties categories call_fees video_fees chamber_fee chamber_duration audioCall videoConsult inPerson');
    // Remove custom filters from query object for QueryBuilder
    const queryWithoutCustomFilters = Object.assign({}, query);
    delete queryWithoutCustomFilters.includeHidden;
    delete queryWithoutCustomFilters.categories;
    delete queryWithoutCustomFilters.specialties;
    delete queryWithoutCustomFilters.avarage_rating;
    delete queryWithoutCustomFilters.minRating;
    delete queryWithoutCustomFilters.maxRating;
    delete queryWithoutCustomFilters.minFee;
    delete queryWithoutCustomFilters.maxFee;
    const queryBuilder = new QueryBuilder_1.QueryBuilder(lawyers, queryWithoutCustomFilters);
    const allLawyers = queryBuilder
        .search(constants_1.lawyerSearchableFields)
        .filter()
        .sort()
        .paginate();
    const [data, meta] = yield Promise.all([
        allLawyers.build().exec(),
        queryBuilder.getMeta(),
    ]);
    return {
        data,
        meta,
    };
});
const updateLawyer = (decodedUser, lawyerId, payload) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    const lawyer = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!decodedUser.userId) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.UNAUTHORIZED, 'You are not authorized to perform this action');
    }
    if (!lawyer) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'lawyer not found');
    }
    // Auto-update chambers_Count when chambers array is provided
    if (Array.isArray(payload.chambers)) {
        payload.chambers_Count = payload.chambers.length;
    }
    // Handle consultation fee arrays properly
    const processedPayload = Object.assign({}, payload);
    // Process call_fees array
    if (payload.call_fees !== undefined) {
        const callFees = payload.call_fees;
        if (Array.isArray(callFees)) {
            processedPayload.call_fees = callFees
                .filter((fee) => fee && (fee.minutes || fee.fee))
                .map((fee) => ({
                minutes: parseInt(fee.minutes) || 0,
                fee: parseInt(fee.fee) || 0
            }));
        }
        else {
            processedPayload.call_fees = [];
        }
    }
    // Process video_fees array
    if (payload.video_fees !== undefined) {
        const videoFees = payload.video_fees;
        if (Array.isArray(videoFees)) {
            processedPayload.video_fees = videoFees
                .filter((fee) => fee && (fee.minutes || fee.fee))
                .map((fee) => ({
                minutes: parseInt(fee.minutes) || 0,
                fee: parseInt(fee.fee) || 0
            }));
        }
        else {
            processedPayload.video_fees = [];
        }
    }
    // Process chamber fee
    if (payload.chamber_fee !== undefined) {
        processedPayload.chamber_fee = parseInt(payload.chamber_fee) || 0;
    }
    if (payload.chamber_duration !== undefined) {
        processedPayload.chamber_duration = parseInt(payload.chamber_duration) || 15;
    }
    // Sync per_consultation_fee to the lowest positive fee if fee fields were updated
    if (payload.per_consultation_fee === undefined &&
        (payload.call_fees !== undefined ||
            payload.video_fees !== undefined ||
            payload.chamber_fee !== undefined)) {
        const candidateFees = [];
        const effectiveCallFees = ((_a = processedPayload.call_fees) !== null && _a !== void 0 ? _a : []);
        const effectiveVideoFees = ((_b = processedPayload.video_fees) !== null && _b !== void 0 ? _b : []);
        const effectiveChamberFee = (_c = processedPayload.chamber_fee) !== null && _c !== void 0 ? _c : 0;
        for (const f of effectiveCallFees) {
            if (typeof (f === null || f === void 0 ? void 0 : f.fee) === 'number' && f.fee > 0)
                candidateFees.push(f.fee);
        }
        for (const f of effectiveVideoFees) {
            if (typeof (f === null || f === void 0 ? void 0 : f.fee) === 'number' && f.fee > 0)
                candidateFees.push(f.fee);
        }
        if (typeof effectiveChamberFee === 'number' && effectiveChamberFee > 0) {
            candidateFees.push(effectiveChamberFee);
        }
        if (candidateFees.length > 0) {
            processedPayload.per_consultation_fee = Math.min(...candidateFees);
        }
    }
    // Direct update for arrays to avoid dot-notation issues
    const directUpdates = {};
    const flatSet = {};
    for (const [key, value] of Object.entries(processedPayload)) {
        if (key === 'call_fees' || key === 'video_fees' || key === 'payoutMethod') {
            directUpdates[key] = value;
        }
        else if (value !== null &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            !(value instanceof Date)) {
            for (const [nestedKey, nestedValue] of Object.entries(value)) {
                flatSet[`${key}.${nestedKey}`] = nestedValue;
            }
        }
        else {
            flatSet[key] = value;
        }
    }
    // Combine both update strategies
    const updateQuery = {
        $set: Object.assign(Object.assign({}, flatSet), directUpdates)
    };
    const updatedLawyer = yield lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, updateQuery, { new: true });
    return updatedLawyer;
});
const getLawyerById = (lawyerId) => __awaiter(void 0, void 0, void 0, function* () {
    const lawyer = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId)
        .populate('availability', 'bookingType month availableDates isActive createdAt updatedAt')
        .populate('userId', 'name phoneNo email profilePhoto isActive')
        .populate('specialties', 'title')
        .populate('categories', 'name slug icon imageUrl _id')
        .populate('services', 'name slug icon')
        .populate('reviews')
        .populate('work_experience')
        .select('-walletId -withdrawals');
    if (!lawyer) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    }
    // Ensure extension_pricing exists with defaults for old documents
    if (!lawyer.extension_pricing) {
        yield lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, {
            $set: { extension_pricing: { enabled: false, per_minute_rate: 0, max_extension_minutes: 30 } }
        });
        lawyer.extension_pricing = { enabled: false, per_minute_rate: 0, max_extension_minutes: 30 };
    }
    yield lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, { $inc: { views: 1 } });
    return lawyer;
});
const saveLawyerByClient = (decodedUser, lawyerId) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    // Get client profile
    const client = yield client_model_1.ClientProfileModel.findOne({ userId: decodedUser.userId });
    if (!client) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Client profile not found');
    }
    // Verify lawyer exists
    const lawyer = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!lawyer) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    }
    // Check if lawyer is already saved
    const isAlreadySaved = (_a = client.savedLawyers) === null || _a === void 0 ? void 0 : _a.some((savedId) => savedId.toString() === lawyerId);
    if (isAlreadySaved) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.BAD_REQUEST, 'Lawyer is already in your saved list');
    }
    // Add lawyer to client's saved list
    yield client_model_1.ClientProfileModel.findByIdAndUpdate(client._id, {
        $push: { savedLawyers: lawyerId },
    });
    // Increment lawyer's favorite count
    yield lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, {
        $inc: { favorite_count: 1 },
    });
    return {
        message: 'Lawyer saved successfully',
        lawyerId,
    };
});
const removeSavedLawyer = (decodedUser, lawyerId) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    // Get client profile
    const client = yield client_model_1.ClientProfileModel.findOne({ userId: decodedUser.userId });
    if (!client) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Client profile not found');
    }
    // Verify lawyer exists
    const lawyer = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!lawyer) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    }
    // Check if lawyer is in saved list
    const isSaved = (_a = client.savedLawyers) === null || _a === void 0 ? void 0 : _a.some((savedId) => savedId.toString() === lawyerId);
    if (!isSaved) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.BAD_REQUEST, 'Lawyer is not in your saved list');
    }
    // Remove lawyer from client's saved list
    yield client_model_1.ClientProfileModel.findByIdAndUpdate(client._id, {
        $pull: { savedLawyers: lawyerId },
    });
    // Decrement lawyer's favorite count (but not below 0)
    yield lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, {
        $inc: { favorite_count: -1 },
    });
    // Ensure favorite_count doesn't go below 0
    const updatedLawyer = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (updatedLawyer && updatedLawyer.favorite_count && updatedLawyer.favorite_count < 0) {
        yield lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, {
            favorite_count: 0,
        });
    }
    return {
        message: 'Lawyer removed from saved list successfully',
        lawyerId,
    };
});
const getMySavedLawyers = (decodedUser) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    // Get client profile with populated saved lawyers
    const client = yield client_model_1.ClientProfileModel.findOne({ userId: decodedUser.userId })
        .populate({
        path: 'savedLawyers',
        populate: [
            { path: 'userId', select: 'name email profile' },
            { path: 'specialties', select: 'name' },
            { path: 'categories', select: 'name slug icon' },
        ]
    });
    if (!client) {
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Client profile not found');
    }
    return {
        savedLawyers: client.savedLawyers || [],
        totalSaved: ((_a = client.savedLawyers) === null || _a === void 0 ? void 0 : _a.length) || 0,
    };
});
// ===== ADMIN FUNCTIONS =====
const adminGetAllLawyers = (query) => __awaiter(void 0, void 0, void 0, function* () {
    const lawyers = lawyer_model_1.LawyerProfileModel.find()
        .populate('userId', 'email profilePhoto isActive isVerified isDeleted createdAt phoneNo')
        .populate('specialties', 'title')
        .populate('categories', 'name slug')
        .select('-walletId -withdrawals -reviews -work_experience -favorite_count -services -lawyerDetails.bar_council_certificate');
    const queryBuilder = new QueryBuilder_1.QueryBuilder(lawyers, query);
    const result = queryBuilder.search(constants_1.lawyerSearchableFields).filter().sort().paginate();
    const [data, meta] = yield Promise.all([result.build().exec(), queryBuilder.getMeta()]);
    return { data, meta };
});
const adminBanLawyer = (lawyerId) => __awaiter(void 0, void 0, void 0, function* () {
    const profile = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!profile)
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    const user = yield user_model_1.UserModel.findById(profile.userId);
    if (!user)
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'User not found');
    const newStatus = user.isActive === user_interface_1.EIsActive.BLOCKED ? user_interface_1.EIsActive.ACTIVE : user_interface_1.EIsActive.BLOCKED;
    yield user_model_1.UserModel.findByIdAndUpdate(profile.userId, { isActive: newStatus });
    return { userId: profile.userId, isActive: newStatus };
});
const adminVerifyLawyer = (lawyerId) => __awaiter(void 0, void 0, void 0, function* () {
    const profile = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!profile)
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    const user = yield user_model_1.UserModel.findById(profile.userId);
    if (!user)
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'User not found');
    const newVerified = !user.isVerified;
    const newActive = newVerified ? user_interface_1.EIsActive.ACTIVE : user_interface_1.EIsActive.INACTIVE;
    yield user_model_1.UserModel.findByIdAndUpdate(profile.userId, {
        isVerified: newVerified,
        isActive: newActive,
    });
    return { userId: profile.userId, isVerified: newVerified, isActive: newActive };
});
const adminDeleteLawyer = (lawyerId) => __awaiter(void 0, void 0, void 0, function* () {
    const profile = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!profile)
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    yield user_model_1.UserModel.findByIdAndUpdate(profile.userId, { isDeleted: true });
    yield lawyer_model_1.LawyerProfileModel.findByIdAndDelete(lawyerId);
    return { deleted: true };
});
const adminUpdateLawyer = (lawyerId, payload) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    const profile = yield lawyer_model_1.LawyerProfileModel.findById(lawyerId);
    if (!profile)
        throw new AppError_1.default(http_status_codes_1.StatusCodes.NOT_FOUND, 'Lawyer not found');
    if (Array.isArray(payload.chambers)) {
        payload.chambers_Count = payload.chambers.length;
    }
    // Handle consultation fee arrays properly
    const processedPayload = Object.assign({}, payload);
    // Process call_fees array - handle both string and array inputs
    if (payload.call_fees !== undefined) {
        const callFees = payload.call_fees;
        if (typeof callFees === 'string') {
            try {
                processedPayload.call_fees = JSON.parse(callFees);
            }
            catch (_d) {
                processedPayload.call_fees = [];
            }
        }
        else if (Array.isArray(callFees)) {
            processedPayload.call_fees = callFees
                .filter((fee) => fee && (fee.minutes || fee.fee)) // Filter out empty entries
                .map((fee) => ({
                minutes: parseInt(fee.minutes) || 0,
                fee: parseInt(fee.fee) || 0
            }));
        }
        else {
            processedPayload.call_fees = [];
        }
    }
    // Process video_fees array - handle both string and array inputs
    if (payload.video_fees !== undefined) {
        const videoFees = payload.video_fees;
        if (typeof videoFees === 'string') {
            try {
                processedPayload.video_fees = JSON.parse(videoFees);
            }
            catch (_e) {
                processedPayload.video_fees = [];
            }
        }
        else if (Array.isArray(videoFees)) {
            processedPayload.video_fees = videoFees
                .filter((fee) => fee && (fee.minutes || fee.fee)) // Filter out empty entries
                .map((fee) => ({
                minutes: parseInt(fee.minutes) || 0,
                fee: parseInt(fee.fee) || 0
            }));
        }
        else {
            processedPayload.video_fees = [];
        }
    }
    // Process chamber fee
    if (payload.chamber_fee !== undefined) {
        processedPayload.chamber_fee = parseInt(payload.chamber_fee) || 0;
    }
    if (payload.chamber_duration !== undefined) {
        processedPayload.chamber_duration = parseInt(payload.chamber_duration) || 15;
    }
    // Sync per_consultation_fee to the lowest positive fee if fee fields were updated
    if (payload.per_consultation_fee === undefined &&
        (payload.call_fees !== undefined ||
            payload.video_fees !== undefined ||
            payload.chamber_fee !== undefined)) {
        const candidateFees = [];
        const effectiveCallFees = ((_a = processedPayload.call_fees) !== null && _a !== void 0 ? _a : []);
        const effectiveVideoFees = ((_b = processedPayload.video_fees) !== null && _b !== void 0 ? _b : []);
        const effectiveChamberFee = (_c = processedPayload.chamber_fee) !== null && _c !== void 0 ? _c : 0;
        for (const f of effectiveCallFees) {
            if (typeof (f === null || f === void 0 ? void 0 : f.fee) === 'number' && f.fee > 0)
                candidateFees.push(f.fee);
        }
        for (const f of effectiveVideoFees) {
            if (typeof (f === null || f === void 0 ? void 0 : f.fee) === 'number' && f.fee > 0)
                candidateFees.push(f.fee);
        }
        if (typeof effectiveChamberFee === 'number' && effectiveChamberFee > 0) {
            candidateFees.push(effectiveChamberFee);
        }
        if (candidateFees.length > 0) {
            processedPayload.per_consultation_fee = Math.min(...candidateFees);
        }
    }
    // Direct update for arrays to avoid dot-notation issues
    const directUpdates = {};
    const flatSet = {};
    for (const [key, value] of Object.entries(processedPayload)) {
        if (key === 'call_fees' || key === 'video_fees' || key === 'payoutMethod') {
            directUpdates[key] = value;
        }
        else if (value !== null &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            !(value instanceof Date)) {
            // Handle nested objects with dot notation
            for (const [nestedKey, nestedValue] of Object.entries(value)) {
                flatSet[`${key}.${nestedKey}`] = nestedValue;
            }
        }
        else {
            // Handle primitive values
            flatSet[key] = value;
        }
    }
    // Combine both update strategies
    const updateQuery = {
        $set: Object.assign(Object.assign({}, flatSet), directUpdates)
    };
    console.log('Updating lawyer with consultation fees:', {
        lawyerId,
        call_fees: processedPayload.call_fees,
        video_fees: processedPayload.video_fees,
        chamber_fee: processedPayload.chamber_fee,
        chamber_duration: processedPayload.chamber_duration,
        updateQuery
    });
    return lawyer_model_1.LawyerProfileModel.findByIdAndUpdate(lawyerId, updateQuery, { new: true })
        .populate('userId', 'email profilePhoto isActive isVerified phoneNo')
        .populate('specialties', 'title')
        .populate('categories', 'name slug');
});
exports.lawyerServices = {
    getPopularLawyers,
    getAllLawyers,
    updateLawyer,
    getLawyerById,
    saveLawyerByClient,
    removeSavedLawyer,
    getMySavedLawyers,
    adminGetAllLawyers,
    adminBanLawyer,
    adminVerifyLawyer,
    adminDeleteLawyer,
    adminUpdateLawyer,
};
