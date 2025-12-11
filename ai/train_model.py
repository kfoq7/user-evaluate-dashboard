import torch
from transformers import AutoTokenizer, AutoModelForCausalLM, TrainingArguments, Trainer
from datasets import Dataset
import json

# 1. Preparar tus datos de entrenamiento
training_data = [
    {
        "input": "Evalúa el rendimiento de Sarah Johnson, empleada de Engineering con score 50 y completion rate 0%. Feedback: Excelente trabajo en el proyecto de refactorización del backend.",
        "output": json.dumps({
            "performanceScore": 85,
            "qualityScore": 88,
            "productivity": 82,
            "strengths": ["Habilidades técnicas sólidas", "Trabajo en equipo"],
            "improvements": ["Gestión del tiempo"],
            "recommendations": ["Capacitación en arquitectura de software"],
            "newGoals": ["Liderar proyecto de microservicios"],
            "suggestedSkills": ["Kubernetes", "Docker"],
            "nextMilestone": "Senior Engineer",
            "trainingNeeded": ["Advanced System Design"]
        })
    },
    # Agregar más ejemplos...
]

# 2. Convertir a Dataset
def format_data(example):
    return {
        "text": f"### Input:\n{example['input']}\n\n### Output:\n{example['output']}"
    }

dataset = Dataset.from_list(training_data)
dataset = dataset.map(format_data)

# 3. Cargar modelo y tokenizer
model_name = "meta-llama/Llama-2-7b-hf"  # o "meta-llama/Llama-3.2-3B"
tokenizer = AutoTokenizer.from_pretrained(model_name)
tokenizer.pad_token = tokenizer.eos_token

model = AutoModelForCausalLM.from_pretrained(
    model_name,
    torch_dtype=torch.float16,
    device_map="auto",
    load_in_8bit=True  # Usar cuantización para ahorrar memoria
)

# 4. Configurar LoRA para fine-tuning eficiente
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training

model = prepare_model_for_kbit_training(model)

lora_config = LoraConfig(
    r=16,
    lora_alpha=32,
    target_modules=["q_proj", "v_proj"],
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM"
)

model = get_peft_model(model, lora_config)

# 5. Configurar entrenamiento
training_args = TrainingArguments(
    output_dir="./hr-evaluator-model",
    num_train_epochs=3,
    per_device_train_batch_size=4,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,
    fp16=True,
    save_total_limit=3,
    logging_steps=10,
    save_steps=100,
)

# 6. Entrenar
trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=dataset,
    tokenizer=tokenizer,
)

trainer.train()

# 7. Guardar modelo
model.save_pretrained("./hr-evaluator-final")
tokenizer.save_pretrained("./hr-evaluator-final")

print("Modelo entrenado y guardado exitosamente!")

