# 監査開始前に関数だけを準備できるよう、定期実行を分離する。
variable "security_monitor" {
  type = object({
    archive_key = string
    enabled     = bool
  })
  default = null
  validation {
    condition     = var.security_monitor == null ? true : can(regex("^tku/security-monitor/.+\\.zip$", var.security_monitor.archive_key))
    error_message = "監視専用アーカイブのキーが必要です。"
  }
}

locals {
  security_jobs     = var.security_monitor == null ? toset([]) : toset(["probe"])
  security_schedule = try(var.security_monitor.enabled, false) ? toset(["probe"]) : toset([])
}

resource "aws_lambda_function" "security" {
  for_each      = local.security_jobs
  function_name = "tku-security-${var.environment}-${each.key}"
  handler       = "index.${each.key}"
  runtime       = "nodejs24.x"
  role          = aws_iam_role.lambda["health_check"].arn
  s3_bucket     = aws_s3_bucket.lambda_archive["health_check"].id
  s3_key        = var.security_monitor.archive_key
  timeout       = 15
  memory_size   = 128
  lifecycle {
    # 認証情報は配備後に各関数へ個別設定する。state の閲覧権限も制限する。
    ignore_changes = [environment]
    precondition {
      condition     = !var.security_monitor.enabled || var.site_monitor_slack != null
      error_message = "定期実行には監視専用のSlack設定が必要です。"
    }
  }
}

resource "aws_cloudwatch_event_rule" "security" {
  for_each            = local.security_schedule
  name                = "tku-security-${var.environment}"
  schedule_expression = "rate(1 minute)"
}
resource "aws_lambda_permission" "security_schedule" {
  for_each      = local.security_schedule
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.security[each.key].function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.security[each.key].arn
}
resource "aws_cloudwatch_event_target" "security" {
  for_each   = local.security_schedule
  arn        = aws_lambda_function.security[each.key].arn
  rule       = aws_cloudwatch_event_rule.security[each.key].name
  depends_on = [aws_lambda_permission.security_schedule]
}
