import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY not found. Email functionality will be disabled.");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

// Domain configuration for multi-domain email support
export const EMAIL_DOMAINS = {
  'kisiselgelisim.tv': {
    from: 'noreply@kisiselgelisim.tv',
    name: 'Kişisel Gelişim TV',
    supportEmail: 'destek@kisiselgelisim.tv',
    templates: {
      welcome: 'd-xxx-kisiselgelisim-welcome',
      resetPassword: 'd-xxx-kisiselgelisim-reset',
      courseEnrollment: 'd-xxx-kisiselgelisim-enrollment',
      eventRegistration: 'd-xxx-kisiselgelisim-event',
    }
  },
  'nefes21.com': {
    from: 'noreply@nefes21.com',
    name: 'NEFES21 Platform',
    supportEmail: 'destek@nefes21.com',
    templates: {
      welcome: 'd-xxx-nefes21com-welcome',
      resetPassword: 'd-xxx-nefes21com-reset',
      courseEnrollment: 'd-xxx-nefes21com-enrollment',
      eventRegistration: 'd-xxx-nefes21com-event',
    }
  },
  'nefes21.org': {
    from: 'noreply@nefes21.org',
    name: 'NEFES21 Organizasyon',
    supportEmail: 'destek@nefes21.org',
    templates: {
      welcome: 'd-xxx-nefes21org-welcome',
      resetPassword: 'd-xxx-nefes21org-reset',
      courseEnrollment: 'd-xxx-nefes21org-enrollment',
      eventRegistration: 'd-xxx-nefes21org-event',
    }
  }
} as const;

export type EmailDomain = keyof typeof EMAIL_DOMAINS;
export type EmailTemplate = keyof typeof EMAIL_DOMAINS[EmailDomain]['templates'];

interface BaseEmailParams {
  to: string;
  domain: EmailDomain;
  subject?: string;
  personalizations?: any[];
}

interface TemplateEmailParams extends BaseEmailParams {
  templateId: string;
  dynamicTemplateData: Record<string, any>;
}

interface SimpleEmailParams extends BaseEmailParams {
  subject: string;
  text?: string;
  html?: string;
}

// Get domain configuration
export function getDomainConfig(domain: EmailDomain) {
  return EMAIL_DOMAINS[domain];
}

// Send email using SendGrid template
export async function sendTemplateEmail(params: TemplateEmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.log('Email would be sent:', params);
    return true; // Return true in development mode
  }

  try {
    const domainConfig = getDomainConfig(params.domain);
    
    const msg = {
      to: params.to,
      from: {
        email: domainConfig.from,
        name: domainConfig.name
      },
      templateId: params.templateId,
      dynamicTemplateData: params.dynamicTemplateData,
      personalizations: params.personalizations || undefined,
    };

    await mailService.send(msg);
    console.log(`Template email sent successfully to ${params.to} from ${params.domain}`);
    return true;
  } catch (error) {
    console.error('SendGrid template email error:', error);
    return false;
  }
}

// Send simple email (text/html)
export async function sendSimpleEmail(params: SimpleEmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.log('Email would be sent:', params);
    return true; // Return true in development mode
  }

  try {
    const domainConfig = getDomainConfig(params.domain);
    
    const msg: any = {
      to: params.to,
      from: {
        email: domainConfig.from,
        name: domainConfig.name
      },
      subject: params.subject,
    };

    if (params.text) msg.text = params.text;
    if (params.html) msg.html = params.html;

    await mailService.send(msg);
    console.log(`Simple email sent successfully to ${params.to} from ${params.domain}`);
    return true;
  } catch (error) {
    console.error('SendGrid simple email error:', error);
    return false;
  }
}

// Pre-defined email functions for common use cases
export async function sendWelcomeEmail(
  userEmail: string, 
  userName: string, 
  domain: EmailDomain
): Promise<boolean> {
  const domainConfig = getDomainConfig(domain);
  
  return sendTemplateEmail({
    to: userEmail,
    domain,
    templateId: domainConfig.templates.welcome,
    dynamicTemplateData: {
      userName,
      loginUrl: `https://${domain}/login`,
      supportEmail: domainConfig.supportEmail,
      platformName: domainConfig.name,
    }
  });
}

export async function sendPasswordResetEmail(
  userEmail: string, 
  userName: string, 
  resetToken: string, 
  domain: EmailDomain
): Promise<boolean> {
  const domainConfig = getDomainConfig(domain);
  
  return sendTemplateEmail({
    to: userEmail,
    domain,
    templateId: domainConfig.templates.resetPassword,
    dynamicTemplateData: {
      userName,
      resetUrl: `https://${domain}/reset-password?token=${resetToken}`,
      supportEmail: domainConfig.supportEmail,
      platformName: domainConfig.name,
    }
  });
}

export async function sendCourseEnrollmentEmail(
  userEmail: string, 
  userName: string, 
  courseName: string, 
  courseUrl: string, 
  domain: EmailDomain
): Promise<boolean> {
  const domainConfig = getDomainConfig(domain);
  
  return sendTemplateEmail({
    to: userEmail,
    domain,
    templateId: domainConfig.templates.courseEnrollment,
    dynamicTemplateData: {
      userName,
      courseName,
      courseUrl: `https://${domain}${courseUrl}`,
      supportEmail: domainConfig.supportEmail,
      platformName: domainConfig.name,
    }
  });
}

export async function sendEventRegistrationEmail(
  userEmail: string, 
  userName: string, 
  eventName: string, 
  eventDate: string, 
  eventUrl: string, 
  domain: EmailDomain
): Promise<boolean> {
  const domainConfig = getDomainConfig(domain);
  
  return sendTemplateEmail({
    to: userEmail,
    domain,
    templateId: domainConfig.templates.eventRegistration,
    dynamicTemplateData: {
      userName,
      eventName,
      eventDate,
      eventUrl: `https://${domain}${eventUrl}`,
      supportEmail: domainConfig.supportEmail,
      platformName: domainConfig.name,
    }
  });
}

// Bulk email functionality
export async function sendBulkEmail(
  recipients: Array<{ email: string; data: Record<string, any> }>,
  templateId: string,
  domain: EmailDomain
): Promise<{ success: number; failed: number }> {
  if (!process.env.SENDGRID_API_KEY) {
    console.log('Bulk email would be sent:', { recipients: recipients.length, templateId, domain });
    return { success: recipients.length, failed: 0 };
  }

  const domainConfig = getDomainConfig(domain);
  let success = 0;
  let failed = 0;

  // SendGrid allows up to 1000 personalizations per request
  const batchSize = 1000;
  
  for (let i = 0; i < recipients.length; i += batchSize) {
    const batch = recipients.slice(i, i + batchSize);
    
    try {
      const personalizations = batch.map(recipient => ({
        to: [{ email: recipient.email }],
        dynamicTemplateData: recipient.data,
      }));

      const msg = {
        from: {
          email: domainConfig.from,
          name: domainConfig.name
        },
        templateId,
        personalizations,
      };

      await mailService.send(msg);
      success += batch.length;
      console.log(`Bulk email batch sent: ${batch.length} emails`);
    } catch (error) {
      console.error('Bulk email batch error:', error);
      failed += batch.length;
    }
  }

  console.log(`Bulk email completed: ${success} success, ${failed} failed`);
  return { success, failed };
}

// Email verification
export async function sendEmailVerificationEmail(
  userEmail: string, 
  userName: string, 
  verificationToken: string, 
  domain: EmailDomain
): Promise<boolean> {
  const domainConfig = getDomainConfig(domain);
  
  return sendSimpleEmail({
    to: userEmail,
    domain,
    subject: `${domainConfig.name} - E-posta Doğrulama`,
    html: `
      <h2>Merhaba ${userName},</h2>
      <p>${domainConfig.name} platformuna hoş geldiniz!</p>
      <p>E-posta adresinizi doğrulamak için aşağıdaki bağlantıya tıklayın:</p>
      <a href="https://${domain}/verify-email?token=${verificationToken}" 
         style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
        E-posta Doğrula
      </a>
      <p>Bu bağlantı 24 saat geçerlidir.</p>
      <p>Sorularınız için: ${domainConfig.supportEmail}</p>
      <hr>
      <small>${domainConfig.name}</small>
    `,
    text: `
      Merhaba ${userName},
      
      ${domainConfig.name} platformuna hoş geldiniz!
      
      E-posta adresinizi doğrulamak için bu bağlantıya gidin:
      https://${domain}/verify-email?token=${verificationToken}
      
      Bu bağlantı 24 saat geçerlidir.
      
      Sorularınız için: ${domainConfig.supportEmail}
      
      ${domainConfig.name}
    `
  });
}