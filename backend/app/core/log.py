from pathlib import Path

from loguru import logger

BASE_DIR = Path(__file__).resolve().parent.parent.parent

info_log_file_path = BASE_DIR / "logs" / "stuout.log"
err_log_file_path = BASE_DIR / "logs" / "error.log"

logger.add(
    info_log_file_path,
    format="{process} {thread} {time:YYYY.MM.DD HH.mm.ss} {level}.{file}.{name}.{module}.{line} {message}",
    rotation="100 MB",
    colorize=True,
    enqueue=True,
    backtrace=True,
    diagnose=True,
    level="INFO",
)
logger.add(
    err_log_file_path,
    format="{time:YYYY.MM.DD HH.mm.ss} {level}.{file}.{name}.{module}.{line} {message}",
    rotation="100 MB",
    colorize=True,
    enqueue=True,
    backtrace=True,
    diagnose=True,
    level="ERROR",
)
