// NEFES21 Email Validation Service
import { db } from "./db";
import { kgtvMailList } from "@shared/schema";
import { eq, and, isNull, or } from "drizzle-orm";
import dns from 'dns';
import { promisify } from 'util';

const resolveMx = promisify(dns.resolveMx);

interface ValidationResult {
  isValid: boolean;
  formatValid: boolean;
  domainValid: boolean;
  error?: string;
}

export class EmailValidator {
  private static instance: EmailValidator;
  private isRunning = false;
  private batchSize = 50;
  private delayBetweenBatches = 2000; // 2 seconds

  static getInstance(): EmailValidator {
    if (!EmailValidator.instance) {
      EmailValidator.instance = new EmailValidator();
    }
    return EmailValidator.instance;
  }

  // Email format validation
  private validateEmailFormat(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Domain MX record validation
  private async validateDomain(domain: string): Promise<boolean> {
    try {
      const mxRecords = await resolveMx(domain);
      return mxRecords && mxRecords.length > 0;
    } catch (error) {
      return false;
    }
  }

  // Validate single email
  public async validateEmail(email: string): Promise<ValidationResult> {
    const formatValid = this.validateEmailFormat(email);
    
    if (!formatValid) {
      return {
        isValid: false,
        formatValid: false,
        domainValid: false,
        error: 'Invalid email format'
      };
    }

    const domain = email.split('@')[1];
    const domainValid = await this.validateDomain(domain);
    
    return {
      isValid: formatValid && domainValid,
      formatValid,
      domainValid,
      error: !domainValid ? 'Domain MX record not found' : undefined
    };
  }

  // Process a batch of pending emails
  private async processBatch(): Promise<void> {
    try {
      // Get pending emails
      const pendingEmails = await db.select()
        .from(kgtvMailList)
        .where(
          or(
            eq(kgtvMailList.emailValidationStatus, 'pending'),
            isNull(kgtvMailList.emailValidationStatus)
          )
        )
        .limit(this.batchSize);

      if (pendingEmails.length === 0) {
        console.log('✓ No pending emails to validate');
        return;
      }

      console.log(`📧 Processing ${pendingEmails.length} emails for validation`);

      for (const emailEntry of pendingEmails) {
        try {
          const validation = await this.validateEmail(emailEntry.email);
          
          // Update email validation status
          await db.update(kgtvMailList)
            .set({
              emailValidationStatus: validation.isValid ? 'valid' : 'invalid',
              emailFormatValid: validation.formatValid,
              emailDomainValid: validation.domainValid,
              emailValidationError: validation.error || null,
              emailValidatedAt: new Date(),
              updatedAt: new Date()
            })
            .where(eq(kgtvMailList.id, emailEntry.id));

          // Auto-remove invalid emails if they have critical issues
          if (!validation.formatValid) {
            console.log(`🗑️ Auto-removing invalid email: ${emailEntry.email}`);
            await db.delete(kgtvMailList)
              .where(eq(kgtvMailList.id, emailEntry.id));
          }

        } catch (error) {
          console.error(`❌ Error validating ${emailEntry.email}:`, error);
          
          // Mark as error but don't delete
          await db.update(kgtvMailList)
            .set({
              emailValidationStatus: 'error',
              emailValidationError: 'Validation failed',
              emailValidatedAt: new Date(),
              updatedAt: new Date()
            })
            .where(eq(kgtvMailList.id, emailEntry.id));
        }
      }

      console.log(`✅ Batch validation completed: ${pendingEmails.length} emails processed`);
      
    } catch (error) {
      console.error('❌ Error in batch processing:', error);
    }
  }

  // Auto-handle unsubscribed emails
  public async processUnsubscribed(): Promise<void> {
    try {
      // Set unsubscribed emails to inactive (don't delete)
      const result = await db.update(kgtvMailList)
        .set({
          isActive: false,
          updatedAt: new Date()
        })
        .where(
          and(
            eq(kgtvMailList.unsubscribed, true),
            eq(kgtvMailList.isActive, true)
          )
        );

      console.log(`🚫 Auto-deactivated ${result.rowCount || 0} unsubscribed emails`);
    } catch (error) {
      console.error('❌ Error processing unsubscribed emails:', error);
    }
  }

  // Start background validation process
  public async startBackgroundValidation(): Promise<void> {
    if (this.isRunning) {
      console.log('📧 Email validation already running');
      return;
    }

    this.isRunning = true;
    console.log('🚀 Starting background email validation...');

    while (this.isRunning) {
      try {
        await this.processBatch();
        await this.processUnsubscribed();
        
        // Wait before next batch
        await new Promise(resolve => setTimeout(resolve, this.delayBetweenBatches));
        
      } catch (error) {
        console.error('❌ Error in background validation:', error);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s on error
      }
    }
  }

  // Stop background validation
  public stopBackgroundValidation(): void {
    this.isRunning = false;
    console.log('⏹️ Background email validation stopped');
  }

  // Get validation statistics
  public async getValidationStats(): Promise<{
    total: number;
    valid: number;
    invalid: number;
    pending: number;
    errors: number;
  }> {
    const [stats] = await db.select({
      total: db.$count(kgtvMailList),
    }).from(kgtvMailList);

    const [validCount] = await db.select({
      count: db.$count(kgtvMailList)
    }).from(kgtvMailList)
      .where(eq(kgtvMailList.emailValidationStatus, 'valid'));

    const [invalidCount] = await db.select({
      count: db.$count(kgtvMailList)
    }).from(kgtvMailList)
      .where(eq(kgtvMailList.emailValidationStatus, 'invalid'));

    const [pendingCount] = await db.select({
      count: db.$count(kgtvMailList)
    }).from(kgtvMailList)
      .where(
        or(
          eq(kgtvMailList.emailValidationStatus, 'pending'),
          isNull(kgtvMailList.emailValidationStatus)
        )
      );

    const [errorCount] = await db.select({
      count: db.$count(kgtvMailList)
    }).from(kgtvMailList)
      .where(eq(kgtvMailList.emailValidationStatus, 'error'));

    return {
      total: stats?.total || 0,
      valid: validCount?.count || 0,
      invalid: invalidCount?.count || 0,
      pending: pendingCount?.count || 0,
      errors: errorCount?.count || 0
    };
  }

  // Manual validation trigger for admin
  public async validateAllEmails(): Promise<void> {
    console.log('🔄 Manual validation triggered - processing all pending emails');
    
    while (true) {
      const pendingEmails = await db.select()
        .from(kgtvMailList)
        .where(
          or(
            eq(kgtvMailList.emailValidationStatus, 'pending'),
            isNull(kgtvMailList.emailValidationStatus)
          )
        )
        .limit(this.batchSize);

      if (pendingEmails.length === 0) {
        break;
      }

      await this.processBatch();
      await new Promise(resolve => setTimeout(resolve, 1000)); // 1s delay
    }
    
    console.log('✅ Manual validation completed');
  }
}

// Export singleton instance
export const emailValidator = EmailValidator.getInstance();