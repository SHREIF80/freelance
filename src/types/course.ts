import type { Timestamp } from 'firebase/firestore';

export type ServiceType = 'consultation' | 'essentials' | 'professional';

export type OccupationType =
  | 'student'
  | 'employee'
  | 'freelancer'
  | 'business_owner'
  | 'other'
  | 'not_specified';

export type ExperienceLevel =
  | 'beginner'
  | 'some_experience'
  | 'experienced'
  | 'not_specified';

export type PlatformExperience = 'yes' | 'no' | 'exploring' | 'not_specified';

export type DayCode = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'flexible';

export type PaymentMethodId = 'instapay' | 'vodafone_cash' | 'bank_transfer';

export type UpgradeClaim = 'none' | 'from_consultation' | 'from_essentials';

export type ApplicationStatus =
  | 'new_application'
  | 'under_review'
  | 'confirmed_awaiting_payment'
  | 'payment_received'
  | 'training_scheduled'
  | 'completed'
  | 'cancelled';

export interface CourseModuleItem {
  id: string;
  number: string;
  titleAr: string;
  titleEn: string;
  topics: string[];
}

export interface ServiceDefinition {
  id: ServiceType;
  nameAr: string;
  nameEn: string;
  priceUsd: number;
  durationAr: string;
  durationEn: string;
  formatAr: string;
  structureAr: string;
  shortDescriptionAr: string;
  fullDescriptionAr: string;
  benefitsAr: string[];
  ctaLabelAr: string;
  noticeAr?: string;
  positioningAr?: string;
  consultationTopics?: string[];
  modules: CourseModuleItem[];
  practicalFeedbackItems?: string[];
  expectedOutcomesAr: string[];
}

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  nameAr: string;
  nameEn: string;
  instructionsAr: string;
  enabled: boolean;
}

export interface InstructorProfile {
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  heroHeadlineAr: string;
  heroSubtitleAr: string;
  heroIntroAr: string;
  aboutSummaryAr: string;
  experienceYears: string;
  educationAr: string;
  highlights: string[];
  organizations: string[];
  photoUrl: string;
  videoUrl: string;
  workshopImages: string[];
}

export interface ContactConfig {
  email: string;
  whatsappNumber: string;
  phoneDisplay: string;
  locationAr: string;
  facebookUrl: string;
  linkedinUrl: string;
  youtubeUrl: string;
}

export interface SiteContent {
  instructor: InstructorProfile;
  services: {
    consultation: ServiceDefinition;
    essentials: ServiceDefinition;
    professional: ServiceDefinition;
  };
  payments: {
    noteAr: string;
    paymentMobileNumber: string;
    showSharedMobileOnPublicSite: boolean;
    methods: PaymentMethodConfig[];
  };
  contact: ContactConfig;
  updatedAt?: Timestamp | Date | null;
}

export interface AdminPaymentSettings {
  paymentMobileNumber: string;
  showSharedMobileOnPublicSite: boolean;
  bankName: string;
  bankAccountHolder: string;
  bankAccountNumberOrIban: string;
  notificationEmail: string;
  whatsappNumber: string;
  updatedAt?: Timestamp | Date | null;
}

export interface CourseApplicationRecord {
  id: string;
  serviceType: ServiceType;
  serviceTitleAr: string;
  listedPriceUsd: number;
  upgradeClaim: UpgradeClaim;
  upgradePreviousRef: string;
  upgradeApproved: boolean;
  finalPriceUsd: number;
  fullName: string;
  email: string;
  whatsapp: string;
  country: string;
  occupation: OccupationType;
  experienceLevel: ExperienceLevel;
  consultationTopic: string;
  consultationQuestion: string;
  courseReason: string;
  skillsToOffer: string;
  workedOnPlatformsBefore: PlatformExperience;
  expectations: string;
  preferredDays: DayCode[];
  preferredTimeOfDay: TimeOfDay;
  preferredTimezone: string;
  scheduleNotes: string;
  surveyMotivation: string;
  surveyKnowledgeLevel: string;
  surveyHasSkill: string;
  surveyTargetPlatform: string;
  surveyBiggestChallenge: string;
  surveyPostCourseGoal: string;
  paymentMethod: PaymentMethodId;
  paymentReference: string;
  status: ApplicationStatus;
  agreedDateTime: string;
  confirmationSentAt: string;
  adminNotes: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}
