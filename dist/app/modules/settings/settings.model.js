"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlatformSettings = void 0;
const mongoose_1 = require("mongoose");
const platformSettingsSchema = new mongoose_1.Schema({
    platformFee: {
        percentage: {
            type: Number,
            min: 0,
            max: 100,
            default: 15,
        },
        type: {
            type: String,
            enum: ['PERCENTAGE', 'FIXED'],
            default: 'PERCENTAGE',
        },
        enabled: {
            type: Boolean,
            default: true,
        },
    },
    payout: {
        minimumAmount: {
            type: Number,
            min: 0,
            default: 1000,
        },
        processingDays: {
            type: Number,
            min: 1,
            default: 7,
        },
        maxPendingPayouts: {
            type: Number,
            min: 1,
            default: 5,
        },
    },
    payment: {
        currency: {
            type: String,
            default: 'BDT',
        },
        taxPercentage: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
        },
        gateway: {
            type: String,
            enum: ['PAYSTATION', 'STRIPE', 'BOTH'],
            default: 'PAYSTATION',
        },
    },
    general: {
        platformName: {
            type: String,
            default: 'LocalGuide',
        },
        supportEmail: {
            type: String,
            default: 'support@localguide.com',
        },
        supportPhone: {
            type: String,
            default: '+8801700000000',
        },
        maintenanceMode: {
            type: Boolean,
            default: false,
        },
        allowNewGuideRegistrations: {
            type: Boolean,
            default: true,
        },
    },
    socialLinks: {
        facebook: {
            type: String,
            default: '',
        },
        twitter: {
            type: String,
            default: '',
        },
        instagram: {
            type: String,
            default: '',
        },
        linkedin: {
            type: String,
            default: '',
        },
        youtube: {
            type: String,
            default: '',
        },
    },
    contacts: {
        address: {
            type: String,
            default: 'Dhaka, Bangladesh',
        },
        phone: {
            type: String,
            default: '+8801700000000',
        },
        email: {
            type: String,
            default: 'contact@localguide.com',
        },
        supportEmail: {
            type: String,
            default: 'support@localguide.com',
        },
        supportPhone: {
            type: String,
            default: '+8801700000000',
        },
        businessHours: {
            type: String,
            default: 'Saturday - Thursday: 9:00 AM - 6:00 PM',
        },
    },
    seo: {
        metaTitle: {
            type: String,
            default: 'LocalGuide - Find Your Perfect Local Tour Guide',
        },
        metaDescription: {
            type: String,
            default: 'Connect with experienced local tour guides and explore destinations like never before.',
        },
        metaKeywords: {
            type: String,
            default: 'local guide, tour guide, travel, tourism, local tours',
        },
    },
    whatsapp: {
        clientNumber: { type: String, default: '' },
        lawyerNumber: { type: String, default: '' },
    },
    // Home Page Cards - Dynamic Images for Flutter App
    homePageCards: {
        videoConsultationCard: {
            image: {
                type: String,
                default: '',
                description: 'Cloudinary image URL for Video Consultation card',
            },
        },
        audioConsultationCard: {
            image: {
                type: String,
                default: '',
                description: 'Cloudinary image URL for Audio Consultation card',
            },
        },
        chatConsultationCard: {
            image: {
                type: String,
                default: '',
                description: 'Cloudinary image URL for Chat Consultation card',
            },
        },
        instantConsultationCard: {
            image: {
                type: String,
                default: '',
                description: 'Cloudinary image URL for Instant Consultation card',
            },
        },
        popularSpecialistCard: {
            image: {
                type: String,
                default: '',
                description: 'Cloudinary image URL for Popular Specialist card',
            },
        },
    },
    // Instant Consultancy Notice - Marquee text shown in Flutter app (leave empty to hide)
    instantConsultancyNotice: {
        type: String,
        default: '',
    },
    // Instant Consultancy Duration - Call duration in minutes
    instantConsultancyDuration: {
        type: Number,
        min: 5,
        max: 60,
        default: 10,
    },
}, {
    timestamps: true,
});
exports.PlatformSettings = (0, mongoose_1.model)('PlatformSettings', platformSettingsSchema);
