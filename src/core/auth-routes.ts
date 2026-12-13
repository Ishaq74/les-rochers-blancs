import type { Locale } from '@/core/i18n';

export type AuthPageId =
  | 'signIn'
  | 'signUp'
  | 'account'
  | 'profile';

const SLUGS: Record<Locale, Record<AuthPageId, string>> = {
  fr: {
    signIn: 'connexion',
    signUp: 'inscription',
    account: 'mon-compte',
    profile: 'profil',
  },
  en: {
    signIn: 'sign-in',
    signUp: 'sign-up',
    account: 'my-account',
    profile: 'profile',
  },
  ar: {
    signIn: 'تسجيل-الدخول',
    signUp: 'إنشاء-حساب',
    account: 'حسابي',
    profile: 'الملف-الشخصي',
  },
  zh: {
    signIn: '登录',
    signUp: '注册',
    account: '我的账户',
    profile: '个人资料',
  },
};

export function authPath(lang: Locale, id: AuthPageId): string {
  return `/${lang}/auth/${SLUGS[lang][id]}`;
}

export function authPageId(lang: Locale, slug: string): AuthPageId | null {
  const routes = SLUGS[lang];
  return (Object.keys(routes) as AuthPageId[]).find((id) => routes[id] === slug) ?? null;
}
