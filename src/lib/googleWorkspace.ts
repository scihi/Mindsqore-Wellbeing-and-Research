/**
 * Google Workspace Integration Service
 * Uses fetch to interact with Google APIs directly from the client using the OAuth token.
 */

export interface SheetData {
  title: string;
  headers: string[];
  rows: any[][];
}

export const googleWorkspaceService = {
  /**
   * Create a Google Sheet and populate it with research data
   */
  async exportToSheets(accessToken: string, data: SheetData): Promise<string> {
    // 1. Create Spreadsheet
    const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        properties: {
          title: data.title
        }
      })
    });

    if (!createRes.ok) {
      const err = await createRes.json();
      throw new Error(`Failed to create spreadsheet: ${err.error?.message || createRes.statusText}`);
    }

    const spreadsheet = await createRes.json();
    const spreadsheetId = spreadsheet.spreadsheetId;

    // 2. Prepare values (headers + rows)
    const values = [data.headers, ...data.rows];

    // 3. Update values
    const updateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:append?valueInputOption=RAW`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        values: values
      })
    });

    if (!updateRes.ok) {
      const err = await updateRes.json();
      throw new Error(`Failed to populate spreadsheet: ${err.error?.message || updateRes.statusText}`);
    }

    return spreadsheet.spreadsheetUrl;
  },

  /**
   * Create a Google Form from a Research Instrument
   */
  async createFormFromInstrument(accessToken: string, instrument: any): Promise<{ formUrl: string; responderUrl: string }> {
    // 1. Create Form
    const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        info: {
          title: instrument.titleSnapshot || instrument.name,
          documentTitle: instrument.titleSnapshot || instrument.name,
          description: instrument.descriptionSnapshot || instrument.description || 'Research Study Instrument'
        }
      })
    });

    if (!createRes.ok) {
      const err = await createRes.json();
      throw new Error(`Failed to create form: ${err.error?.message || createRes.statusText}`);
    }

    const form = await createRes.json();
    const formId = form.formId;

    // 2. Add Questions
    const items: any[] = [];
    if (instrument.sections) {
      instrument.sections.forEach((section: any) => {
        section.questions.forEach((q: any) => {
          items.push(q);
        });
      });
    } else if (instrument.items) {
      items.push(...instrument.items);
    }

    const requests = items.map((item: any, index: number) => {
      let question: any = {
        required: item.required
      };

      if (item.type === 'short_text' || item.type === 'text') {
        question.textQuestion = { paragraph: item.type === 'text' };
      } else if (item.type === 'choice' || item.type === 'multiple_choice' || item.type === 'radio') {
        question.choiceQuestion = {
          type: 'RADIO',
          options: (item.options || []).map((opt: any) => ({ value: opt.label || opt.text }))
        };
      } else if (item.type === 'checkbox') {
        question.choiceQuestion = {
          type: 'CHECKBOX',
          options: (item.options || []).map((opt: any) => ({ value: opt.label || opt.text }))
        };
      }

      return {
        createItem: {
          item: {
            title: item.title || item.questionText,
            description: item.description,
            questionItem: { question }
          },
          location: { index }
        }
      };
    });

    if (requests.length > 0) {
      const updateRes = await fetch(`https://forms.googleapis.com/v1/forms/${formId}:batchUpdate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: requests
        })
      });

      if (!updateRes.ok) {
        const err = await updateRes.json();
        console.error('Failed to add items to form:', err);
      }
    }

    return {
      formUrl: `https://docs.google.com/forms/d/${formId}/edit`,
      responderUrl: `https://docs.google.com/forms/d/${formId}/viewform`
    };
  }
};
