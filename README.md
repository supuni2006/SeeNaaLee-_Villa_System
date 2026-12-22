# SeeNaaLee Villa management system

Back end (terminal 1)

    cd backend
    pip install -r requirements.txt
    ADMIN_KEY="choose-a-long-key" uvicorn main:app --port 8000

Windows PowerShell: `$env:ADMIN_KEY="choose-a-long-key"; uvicorn main:app --port 8000`

Front end (terminal 2)

    cd frontend
    npm install
    npm run dev

Staff system: http://localhost:3000  |  Guest booking: http://localhost:3000/book

Optional settings: TAX_PERCENT (default 0), WEB_ORIGIN, NEXT_PUBLIC_API.
Sample rooms, rates, tables and menu are placeholders. Change them in Room management and Settings.
Before going live: add HTTPS, separate staff logins, booking spam protection and database backups.
