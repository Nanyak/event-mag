import { SQSClient, SendMessageCommand, ReceiveMessageCommand, DeleteMessageCommand} from "@aws-sdk/client-sqs";
import dotenv from 'dotenv';
dotenv.config();
const region = process.env.AWS_REGION || "us-east-1";
const accessKey = process.env.AWS_ACCESS_KEY;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
const QueueUrl = process.env.AWS_QUEUE_URL;
if (!accessKey || !secretAccessKey) {
  throw new Error("AWS credentials or bucket name are not defined");
}
const sqsClient = new SQSClient({
  region,
  credentials: {
    accessKeyId: accessKey,
    secretAccessKey: secretAccessKey,
  },
});
// export async function sendMessage(message: String, queueName:String) {
//     const command = new SendMessageCommand({
//     QueueUrl: QueueUrl,
//     MessageBody: JSON.stringify({message:message, queueName:queueName}),
//     MessageGroupId: "default",
//     MessageDeduplicationId: Date.now().toString()
//   });
  
//   try {
//     const response = await sqsClient.send(command);
//     console.log("Message sent:", response.MessageId);
//     return response.MessageId;
//   } catch (error) {
//     console.error("Error sending message:", error);
//     throw error;
//   }
// }
// export async function receiveMessage(queueName:String, batchSize:number) {
//     const command = new ReceiveMessageCommand({
//     QueueUrl:  QueueUrl,
//     MaxNumberOfMessages: batchSize,
//     WaitTimeSeconds: 10,
//   });


//   try {
//     const response = await sqsClient.send(command);
//     console.log("Message received:", response.Messages);
//     return response.Messages;
//   } catch (error) {
//     console.error("Error receiving message:", error);
//     throw error;
//   }
// }
// export const deleteMessage = async (receiptHandle: string) => {
//   const command = new DeleteMessageCommand({
//     QueueUrl:  QueueUrl,
//     ReceiptHandle: receiptHandle,
//   });

//   try {
//     const response = await sqsClient.send(command);
//     console.log("Message deleted:", response);
//     return response;
//   } catch (error) {
//     console.error("Error deleting message:", error);
//     throw error;
//   }
// };
export async function sendMessage(message: string, queueName:string) {
    const messageData = JSON.parse(message);
    const { userId, eventId } = messageData;
    const command = new SendMessageCommand({
    QueueUrl: QueueUrl,
    MessageBody: JSON.stringify({message:message, queueName:queueName}),
    MessageGroupId: eventId,
    MessageDeduplicationId: `${userId}-${eventId}`
  });
  
  try {
    const response = await sqsClient.send(command);
    console.log("Message sent:", response.MessageId);
    return response.MessageId;
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
}
export async function receiveMessage(queueName: string, batchSize: number) {
  const command = new ReceiveMessageCommand({
    QueueUrl: QueueUrl,
    MaxNumberOfMessages: batchSize,
    WaitTimeSeconds: 10,
    VisibilityTimeout: 30, // Hide message for 30 seconds while processing
    MessageAttributeNames: ["All"]
  });

  try {
    const response = await sqsClient.send(command);
    
    if (!response.Messages || response.Messages.length === 0) {
      return [];
    }
    
    // Return all messages - filtering by queue name is handled by the queue name in the message body
    return response.Messages.map(message => ({
      ...message,
      Body: message.Body
    }));
  } catch (error) {
    console.error("Error receiving message:", error);
    throw error;
  }
}



//   try {
//     const response = await sqsClient.send(command);
//     console.log("Message received:", response.Messages);
//     return response.Messages;
//   } catch (error) {
//     console.error("Error receiving message:", error);
//     throw error;
//   }
// }
export const deleteMessage = async (receiptHandle: string) => {
  const command = new DeleteMessageCommand({
    QueueUrl:  QueueUrl,
    ReceiptHandle: receiptHandle,
  });

  try {
    const response = await sqsClient.send(command);
    console.log("Message deleted:", response);
    return response;
  } catch (error) {
    console.error("Error deleting message:", error);
    throw error;
  }
};
