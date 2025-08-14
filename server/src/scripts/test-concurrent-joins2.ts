import axios from 'axios';

const API_URL = 'http://localhost:3001';
const EVENT_ID = '6843226ef6aeb274c0061398'; // Replace with your actual event ID

async function joinQueue(userId: string) {
  try {
    // 1. Send join request
    await axios.post(`${API_URL}/sqs/queue/join`, {
      userId,
      eventId: EVENT_ID,
      metadata: {
        testUser: true,
        joinTime: new Date().toISOString()
      }
    });

    // 2. Poll for position
    let position = null;
    let attempts = 0;
    while (position === null && attempts < 20) { // Try for up to 10 seconds
      await new Promise(res => setTimeout(res, 500));
      try {
        const res = await axios.get(`${API_URL}/sqs/queue/position/${userId}?eventId=${EVENT_ID}`);
        if (res.data && res.data.position && res.data.status === 'waiting') {
          position = res.data.position;
        }
      } catch {}
      attempts++;
    }

    return {
      userId,
      success: position !== null,
      position: position,
    };
  } catch (error) {
    return {
      userId,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

async function testConcurrentJoins() {
  console.log('Starting concurrent join test...');
  console.log(`Event ID: ${EVENT_ID}`);
  console.log('-----------------------------------');

  // Create 10 test users
  const testUsers = Array.from({ length: 10 }, (_, i) => `test-user-${i + 21}`);
  
  // Join queue concurrently
  console.log('Sending concurrent join requests...');
  const startTime = Date.now();
  
  const results = await Promise.all(
    testUsers.map(userId => joinQueue(userId))
  );
  
  const endTime = Date.now();
  const duration = endTime - startTime;

  // Analyze results
  const successfulJoins = results.filter(r => r.success);
  const failedJoins = results.filter(r => !r.success);
  const positions = successfulJoins.map(r => r.position).sort((a, b) => a - b);

  console.log('\nTest Results:');
  console.log('-----------------------------------');
  console.log(`Total requests: ${results.length}`);
  console.log(`Successful joins: ${successfulJoins.length}`);
  console.log(`Failed joins: ${failedJoins.length}`);
  console.log(`Test duration: ${duration}ms`);
  console.log('\nQueue Positions:');
  positions.forEach((pos, i) => {
    console.log(`User ${i + 1}: Position ${pos}`);
  });

  if (failedJoins.length > 0) {
    console.log('\nFailed Requests:');
    failedJoins.forEach(fail => {
      console.log(`User ${fail.userId}: ${fail.error}`);
    });
  }

  // Check for duplicate positions
  const uniquePositions = new Set(positions);
  if (uniquePositions.size !== positions.length) {
    console.log('\nWARNING: Duplicate positions detected!');
    const duplicates = positions.filter((pos, i) => positions.indexOf(pos) !== i);
    console.log('Duplicate positions:', duplicates);
  }
}

// Run the test
testConcurrentJoins().catch(console.error); 