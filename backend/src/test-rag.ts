import axios from 'axios';

const PORT = process.env.PORT || 3001;
const BASE_URL = `http://localhost:${PORT}/api/research`;

async function testRagFlow() {
    console.log('--- STARTING RAG FLOW TEST ---');

    const documentContent = `
| Season    | Winner            |
| --------- | ----------------- |
| 1999–2000 | Manchester United |
| 2000–01   | Manchester United |
| 2001–02   | Arsenal           |
| 2002–03   | Manchester United |
| 2003–04   | Arsenal           |
| 2004–05   | Chelsea           |
| 2005–06   | Chelsea           |
| 2006–07   | Manchester United |
| 2007–08   | Manchester United |
| 2008–09   | Manchester United |
| 2009–10   | Chelsea           |
`;

    try {
        console.log('\\n1. Ingesting Document...');
        const ingestRes = await axios.post(`${BASE_URL}/rag/ingest`, {
            title: 'Premier League Winners (1999-2010)',
            content: documentContent
        });
        console.log('Ingest Response:', ingestRes.data);

        console.log('\\n2. Verifying Document is listed...');
        const docsRes = await axios.get(`${BASE_URL}/rag/docs`);
        console.log('Docs List:', docsRes.data.data.documents.map((d: any) => d.title));

        console.log('\\n3. Querying the Research Agent...');
        const sessionId = 'test-rag-session-' + Date.now();
        const chatRes = await axios.post(`${BASE_URL}/chat`, {
            sessionId,
            message: 'According to my notes, who won the Premier League in the 2003-04 season?'
        });
        
        console.log('\\nAgent Final Answer:');
        console.log(chatRes.data.data.finalAnswer);
        
        console.log('\\nTrace Steps:');
        chatRes.data.data.steps.forEach((step: any, i: number) => {
            if (step.type === 'executing') {
                console.log(`Step ${i}: Executed tool [${step.toolName}] with args:`, step.args);
            }
            if (step.type === 'toolResult') {
                 console.log(`Step ${i}: Tool [${step.toolName}] returned result snippets.`);
            }
        });

    } catch (error: any) {
        if (error.response) {
            console.error('Error response:', error.response.data);
        } else {
            console.error('Error:', error.message);
        }
    }
}

testRagFlow();
