import type { Locale } from '@/core/i18n';

// Transactional email copy. Kept separate from the site catalogue because
// these strings are rendered into HTML emails, not into Astro pages.

export interface EmailLayoutStrings {
  fallbackLink: string;
  footer: string;
}

export interface EmailTextStrings {
  subject: string;
  heading: string;
  greeting: string;
  body: string;
  button: string;
  ignore: string;
}

export interface VerifyEmailStrings extends EmailTextStrings {}
export interface ResetPasswordStrings extends EmailTextStrings {
  expiry: string;
}
export interface DeleteAccountStrings extends EmailTextStrings {
  warning: string;
}
export interface ContactFormStrings extends EmailTextStrings {
  fieldName: string;
  fieldEmail: string;
  fieldMessage: string;
  footer: string;
}

export interface EmailTranslations {
  layout: EmailLayoutStrings;
  verifyEmail: VerifyEmailStrings;
  resetPassword: ResetPasswordStrings;
  deleteAccount: DeleteAccountStrings;
  contactForm: ContactFormStrings;
}

const translations: Record<Locale, EmailTranslations> = {
  fr: {
    layout: {
      fallbackLink: 'Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur\u00a0:',
      footer: 'Cet email a été envoyé automatiquement par Les Rochers Blancs. Merci de ne pas y répondre.',
    },
    verifyEmail: {
      subject: 'Confirmez votre adresse email',
      heading: 'Confirmez votre email',
      greeting: 'Bonjour {name},',
      body: 'Merci de votre confiance. Confirmez votre adresse email en cliquant sur le bouton ci-dessous pour finaliser votre inscription.',
      button: 'Vérifier mon email',
      ignore: 'Si vous n’avez pas créé de compte chez Les Rochers Blancs, ignorez simplement cet email.',
    },
    resetPassword: {
      subject: 'Réinitialisez votre mot de passe',
      heading: 'Réinitialisation du mot de passe',
      greeting: 'Bonjour {name},',
      body: 'Nous avons reçu une demande de réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.',
      button: 'Réinitialiser mon mot de passe',
      expiry: 'Ce lien expire dans 1 heure.',
      ignore: 'Si vous n’êtes pas à l’origine de cette demande, ignorez cet email : votre mot de passe restera inchangé.',
    },
    deleteAccount: {
      subject: 'Confirmation de la suppression de votre compte',
      heading: 'Suppression de votre compte',
      greeting: 'Bonjour {name},',
      body: 'Vous avez demandé la suppression de votre compte. Confirmez cette action en cliquant sur le bouton ci-dessous.',
      button: 'Confirmer la suppression',
      warning: 'Attention : cette action est définitive et toutes vos données seront supprimées.',
      ignore: 'Si vous n’avez pas demandé cette suppression, ignorez cet email : votre compte restera actif.',
    },
    contactForm: {
      subject: 'Nouveau message de contact',
      heading: 'Nouveau message depuis le formulaire de contact',
      greeting: 'Bonjour,',
      body: 'Un visiteur vient d’envoyer un message via le formulaire de contact du site Les Rochers Blancs.',
      button: 'Répondre',
      ignore: 'Si ce message ne vous concerne pas, vous pouvez ignorer cet email.',
      fieldName: 'Nom',
      fieldEmail: 'Email',
      fieldMessage: 'Message',
      footer: 'Envoyé via le formulaire de contact de Les Rochers Blancs.',
    },
  },
  en: {
    layout: {
      fallbackLink: 'If the button does not work, copy and paste this link into your browser:',
      footer: 'This email was sent automatically by Les Rochers Blancs. Please do not reply.',
    },
    verifyEmail: {
      subject: 'Verify your email address',
      heading: 'Verify your email',
      greeting: 'Hello {name},',
      body: 'Thank you for joining us. Please confirm your email address by clicking the button below.',
      button: 'Verify my email',
      ignore: 'If you did not create an account with Les Rochers Blancs, you can safely ignore this email.',
    },
    resetPassword: {
      subject: 'Reset your password',
      heading: 'Password reset',
      greeting: 'Hello {name},',
      body: 'We received a request to reset your password. Click the button below to choose a new one.',
      button: 'Reset my password',
      expiry: 'This link expires in 1 hour.',
      ignore: 'If you did not request this reset, ignore this email — your password will remain unchanged.',
    },
    deleteAccount: {
      subject: 'Confirm account deletion',
      heading: 'Delete your account',
      greeting: 'Hello {name},',
      body: 'You requested deletion of your account. Please confirm this action by clicking the button below.',
      button: 'Confirm deletion',
      warning: 'Warning: this action is permanent and all your data will be deleted.',
      ignore: 'If you did not request this deletion, ignore this email — your account will remain active.',
    },
    contactForm: {
      subject: 'New contact message',
      heading: 'New message from the contact form',
      greeting: 'Hello,',
      body: 'A visitor has just sent a message through the Les Rochers Blancs contact form.',
      button: 'Reply',
      ignore: 'If this message is not for you, you can ignore this email.',
      fieldName: 'Name',
      fieldEmail: 'Email',
      fieldMessage: 'Message',
      footer: 'Sent via the Les Rochers Blancs contact form.',
    },
  },
  ar: {
    layout: {
      fallbackLink: 'إذا لم يعمل الزر، انسخ هذا الرابط والصقه في متصفحك:',
      footer: 'تم إرسال هذا البريد تلقائيًا من قِبل Les Rochers Blancs. يرجى عدم الرد عليه.',
    },
    verifyEmail: {
      subject: 'أكّد عنوان بريدك الإلكتروني',
      heading: 'تأكيد البريد الإلكتروني',
      greeting: 'مرحبًا {name}،',
      body: 'شكرًا لثقتك بنا. يرجى تأكيد عنوان بريدك الإلكتروني بالنقر على الزر أدناه.',
      button: 'تأكيد بريدي الإلكتروني',
      ignore: 'إذا لم تقم بإنشاء حساب لدى Les Rochers Blancs، يمكنك تجاهل هذا البريد.',
    },
    resetPassword: {
      subject: 'أعد تعيين كلمة المرور',
      heading: 'إعادة تعيين كلمة المرور',
      greeting: 'مرحبًا {name}،',
      body: 'تلقينا طلبًا لإعادة تعيين كلمة المرور الخاصة بك. انقر على الزر أدناه لاختيار كلمة مرور جديدة.',
      button: 'إعادة تعيين كلمة المرور',
      expiry: 'تنتهي صلاحية هذا الرابط خلال ساعة واحدة.',
      ignore: 'إذا لم تطلب ذلك، تجاهل هذا البريد؛ ستبقى كلمة المرور دون تغيير.',
    },
    deleteAccount: {
      subject: 'تأكيد حذف الحساب',
      heading: 'حذف حسابك',
      greeting: 'مرحبًا {name}،',
      body: 'لقد طلبت حذف حسابك. يرجى تأكيد ذلك بالنقر على الزر أدناه.',
      button: 'تأكيد الحذف',
      warning: 'تحذير: هذا الإجراء نهائي وسيتم حذف جميع بياناتك.',
      ignore: 'إذا لم تطلب حذف الحساب، تجاهل هذا البريد؛ سيبقى حسابك نشطًا.',
    },
    contactForm: {
      subject: 'رسالة اتصال جديدة',
      heading: 'رسالة جديدة من نموذج الاتصال',
      greeting: 'مرحبًا،',
      body: 'أرسل أحد الزوار رسالة عبر نموذج الاتصال في موقع Les Rochers Blancs.',
      button: 'الرد',
      ignore: 'إذا كانت هذه الرسالة غير موجهة إليك، يمكنك تجاهل هذا البريد.',
      fieldName: 'الاسم',
      fieldEmail: 'البريد الإلكتروني',
      fieldMessage: 'الرسالة',
      footer: 'أُرسلت عبر نموذج الاتصال في موقع Les Rochers Blancs.',
    },
  },
  zh: {
    layout: {
      fallbackLink: '如果按钮无法使用，请将此链接复制并粘贴到浏览器中：',
      footer: '本邮件由 Les Rochers Blancs 自动发送，请勿回复。',
    },
    verifyEmail: {
      subject: '确认您的电子邮箱',
      heading: '确认电子邮箱',
      greeting: '您好，{name}，',
      body: '感谢您的信任。请点击下方按钮确认您的电子邮箱地址。',
      button: '确认邮箱',
      ignore: '如果您未在 Les Rochers Blancs 注册账号，请忽略此邮件。',
    },
    resetPassword: {
      subject: '重置您的密码',
      heading: '密码重置',
      greeting: '您好，{name}，',
      body: '我们收到了重置密码的请求。点击下方按钮设置新密码。',
      button: '重置密码',
      expiry: '此链接将在 1 小时后失效。',
      ignore: '如果不是您本人操作，请忽略此邮件，您的密码不会改变。',
    },
    deleteAccount: {
      subject: '确认删除账号',
      heading: '删除您的账号',
      greeting: '您好，{name}，',
      body: '您申请删除账号。请点击下方按钮确认此操作。',
      button: '确认删除',
      warning: '注意：此操作不可撤销，您的所有数据将被永久删除。',
      ignore: '如果不是您本人操作，请忽略此邮件，您的账号仍将保持有效。',
    },
    contactForm: {
      subject: '新的联系留言',
      heading: '来自联系表单的新留言',
      greeting: '您好，',
      body: '有一位访客通过 Les Rochers Blancs 网站联系表单发送了留言。',
      button: '回复',
      ignore: '如果此留言与您无关，请忽略此邮件。',
      fieldName: '姓名',
      fieldEmail: '邮箱',
      fieldMessage: '留言',
      footer: '通过 Les Rochers Blancs 联系表单发送。',
    },
  },
};

export function getEmailTranslations(locale: Locale): EmailTranslations {
  return translations[locale] ?? translations.fr;
}

/**
 * Replace `{name}`-style placeholders. Values are inserted verbatim: the
 * shared layout escapes the finished string exactly once via `esc()`.
 */
export function interpolate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  );
}
