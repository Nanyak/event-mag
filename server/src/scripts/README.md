# Queue Test Scripts

This directory contains test scripts for the queue system.

## Concurrent Join Test

The `test-concurrent-joins.ts` script simulates 20 users joining the queue simultaneously to test the atomic join operations.

### Setup

1. Install dependencies:
```bash
cd server/src/scripts
npm install
```

2. Update the `EVENT_ID` in `test-concurrent-joins.ts` with your actual event ID.

### Running the Test

```bash
npm run test:concurrent
```

### What the Test Does

1. Creates 20 test users with IDs `test-user-1` through `test-user-20`
2. Sends concurrent join requests for all users
3. Analyzes the results:
   - Number of successful/failed joins
   - Queue positions assigned
   - Test duration
   - Checks for duplicate positions
   - Reports any errors

### Expected Results

With the atomic join implementation:
- All 20 requests should succeed
- Each user should get a unique position
- No duplicate positions should be detected
- The test should complete quickly (typically < 1 second)

### Troubleshooting

If you see duplicate positions or failed requests:
1. Check that the Redis service is running
2. Verify the EVENT_ID is correct
3. Ensure the queue worker is running
4. Check the server logs for any errors 