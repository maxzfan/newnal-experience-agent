import { newnal } from '@/lib/newnal/client';

async function main() {
  const did = process.argv[2];
  if (!did) {
    console.error('Usage: tsx scripts/dump-profile.ts <did>');
    process.exit(1);
  }

  try {
    const profile = await newnal.getPersonalAIProfile({ did });
    console.log(JSON.stringify(profile, null, 2));
  } catch (error) {
    console.error('Error fetching profile:', error);
    process.exit(1);
  }
}

main();
