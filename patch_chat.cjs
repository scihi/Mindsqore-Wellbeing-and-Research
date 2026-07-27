const fs = require('fs');
let code = fs.readFileSync('src/components/chat/GeminiChatbox.tsx', 'utf-8');

const targetStr = `              try {
                // Remove trailing whitespace or multiple chunks if combined
                const cleanDataStr = dataStr.trim();
                if (!cleanDataStr || cleanDataStr === '{}') continue;
                
                // If it contains multiple concatenated objects (e.g. {}{}), split them
                const objects = cleanDataStr.match(/\\{.*?\\}(?=\\{|$)/g) || [cleanDataStr];
                
                for (const objStr of objects) {
                  const data = JSON.parse(objStr);
                  if (data.error) {
                    throw new Error(data.error);
                  }
                  if (data.text) {
                    setMessages(prev => prev.map(m => 
                      m.id === modelMsgId ? { ...m, text: m.text + data.text } : m
                    ));
                  }
                }
              } catch (err) {
                console.error("Parse error on chunk:", dataStr, err);
              }`;

const replaceStr = `              try {
                let cleanDataStr = dataStr.trim();
                if (!cleanDataStr || cleanDataStr === '{}') continue;
                
                // Extremely simple fallback if multiple chunks are smushed (e.g. }{ -> },{ )
                // Better approach: wrap in array bracket
                if (cleanDataStr.includes('}{')) {
                   cleanDataStr = '[' + cleanDataStr.replace(/\\}\\{/g, '},{') + ']';
                   const arr = JSON.parse(cleanDataStr);
                   for (const data of arr) {
                     if (data.error) throw new Error(data.error);
                     if (data.text) {
                       setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, text: m.text + data.text } : m));
                     }
                   }
                } else {
                  const data = JSON.parse(cleanDataStr);
                  if (data.error) {
                    throw new Error(data.error);
                  }
                  if (data.text) {
                    setMessages(prev => prev.map(m => 
                      m.id === modelMsgId ? { ...m, text: m.text + data.text } : m
                    ));
                  }
                }
              } catch (err) {
                console.error("Parse error on chunk:", dataStr, err);
              }`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/components/chat/GeminiChatbox.tsx', code);
