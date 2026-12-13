package ir.speaking

import io.ktor.server.application.*
import ir.speaking.core.*

fun main(args: Array<String>) {
    io.ktor.server.netty.EngineMain.main(args)
}

fun Application.module() {
    configureDatabases()
    configureDI()
    configureSecurity()
    configureSerialization()
    configureCORS()
    configureRoutingException()
    configureRouting()
    startLeitnerReminderScheduler()
}

private fun Application.startLeitnerReminderScheduler() {
    val scheduler = ir.speaking.feature.leitner.reminder.LeitnerReminderScheduler()
    scheduler.start()
    monitor.subscribe(ApplicationStopping) { scheduler.stop() }
}
