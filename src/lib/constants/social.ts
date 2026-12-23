export const SOCIAL_LINKS = {
  youtube: 'https://youtube.com/@propertyspot0?si=KF-C6lNd-bqgPWNZ',
  instagram: 'https://www.instagram.com/propertyspot_?lqvp=MXFuZXhocDBkM2s2aw==',
  facebook: 'https://www.facebook.com/share/1D8Bdb1Mwj/',
  linkedin: '', // Pending client LinkedIn company URL
} as const;

export type SocialPlatformKey = keyof typeof SOCIAL_LINKS;
