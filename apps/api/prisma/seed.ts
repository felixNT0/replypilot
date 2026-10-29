import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Create a test user
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'User',
    },
  });

  console.log('Created user:', user.email);

  // Create a test business
  const business = await prisma.business.upsert({
    where: { id: 'test-business-id' },
    update: {},
    create: {
      id: 'test-business-id',
      name: 'Test Business',
      description: 'A test business for ReplyPilot',
      industry: 'Retail',
      address: '123 Test Street',
      contactInfo: 'contact@testbusiness.com',
    },
  });

  console.log('Created business:', business.name);

  // Create business membership
  const member = await prisma.businessMember.upsert({
    where: {
      userId_businessId: {
        userId: user.id,
        businessId: business.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      businessId: business.id,
      role: 'OWNER',
    },
  });

  console.log('Created business membership');

  // Create sample FAQ
  await prisma.fAQ.create({
    data: {
      businessId: business.id,
      question: 'What are your opening hours?',
      answer: 'We are open Monday to Friday, 9 AM to 6 PM.',
      category: 'General',
      priority: 10,
    },
  });

  console.log('Created sample FAQ');

  // Create sample product
  await prisma.product.create({
    data: {
      businessId: business.id,
      name: 'Sample Product',
      description: 'A sample product for testing',
      price: 29.99,
      category: 'General',
    },
  });

  console.log('Created sample product');

  // Create AI configuration
  await prisma.aiConfiguration.create({
    data: {
      businessId: business.id,
      modelName: 'gemini-1.5-flash',
      apiKey: process.env.GEMINI_API_KEY || 'test-api-key',
      maxTokens: 1000,
      temperature: 0.7,
      systemPrompt: 'You are a helpful customer service assistant.',
      responseTone: 'professional',
      preferredLanguage: 'en',
    },
  });

  console.log('Created AI configuration');

  console.log('Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
