import { newnal } from '@/lib/newnal/client';

async function main() {
  try {
    console.log('Searching for "Korean food" in Newnal Universe...');
    const result = await newnal.searchPersonalAIs({ query: 'Korean food' });
    console.log(`Found ${result.personal_ai.length} results:`);
    result.personal_ai.slice(0, 5).forEach((ai) => {
      console.log(`- ${ai.ai_name} (${ai.ai_did}): ${ai.match_reason}`);
    });
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

main();
