import { newnal } from '@/lib/newnal/client';

async function main() {
  const did = process.argv[2];
  if (!did) {
    console.error('Usage: npx tsx scripts/test-newnal.ts <your-did>');
    process.exit(1);
  }

  try {
    console.log(`Testing Newnal API with DID: ${did}\n`);
    
    console.log('1. Searching for "food" experiences...');
    const search = await newnal.searchPersonalAIs({ query: 'food' });
    console.log(`   ✓ Found ${search.personal_ai.length} results\n`);

    console.log(`2. Fetching profile for DID: ${did}`);
    const profile = await newnal.getPersonalAIProfile({ did });
    console.log(`   ✓ Profile name: ${profile.personal_data.basic.info.name}\n`);

    console.log('✅ Newnal API is working!');
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
    if (error instanceof Error && error.name === 'NewnalNotFoundError') {
      console.error('\n⚠️  DID not found. Check that:');
      console.error('   1. Your DID is correct (should start with "did:")');
      console.error('   2. Your DID exists in the Newnal system');
      console.error('   3. Your NEWNAL_API_KEY is valid');
    }
    process.exit(1);
  }
}

main();
