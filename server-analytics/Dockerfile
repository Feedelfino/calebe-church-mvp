FROM python:3.12-slim

# Evita geração de arquivos .pyc e garante logs imediatos no terminal Docker
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Instala dependências primeiro para cache eficiente
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copia apenas o código da aplicação
COPY app ./app

EXPOSE 8000

# Sobe o servidor Uvicorn escutando em todas as interfaces da rede interna Docker
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]