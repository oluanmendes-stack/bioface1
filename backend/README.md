# DeepFace local

Este backend roda o reconhecimento facial localmente para o app React.

## Instalar

```powershell
cd C:\Users\Licitacao\Downloads\src\src\backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
```

## Rodar

```powershell
.\.venv\Scripts\python deepface_server.py
```

O app React chama `http://127.0.0.1:5055/identify`.
